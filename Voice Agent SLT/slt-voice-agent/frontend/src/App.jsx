import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";

const WS_URL = "ws://localhost:8000/ws/voice";

function floatTo16BitPCM(float32Array) {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}

function uint8ToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

function base64ToFloat32(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export default function App() {
  const [status, setStatus] = useState("idle"); // idle | connecting | listening | speaking | error
  const [errorMsg, setErrorMsg] = useState("");
  const [transcript, setTranscript] = useState([]);
  const [textInput, setTextInput] = useState("");

  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const inputCtxRef = useRef(null);
  const outputCtxRef = useRef(null);
  const processorRef = useRef(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef([]);
  const manualCloseRef = useRef(false);

  const stopPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch (err) {
        console.debug("Audio source already stopped:", err);
      }
    });
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  }, []);

  const cleanupMediaAndAudio = useCallback(() => {
    stopPlayback();
    try {
      processorRef.current?.disconnect();
    } catch (err) {
      console.debug("Processor already disconnected:", err);
    }
    processorRef.current = null;

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch((err) => {
        console.debug("Input AudioContext close skipped:", err);
      });
      inputCtxRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, [stopPlayback]);

  const endSession = useCallback(() => {
    manualCloseRef.current = true;
    cleanupMediaAndAudio();

    const ws = wsRef.current;
    wsRef.current = null;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close(1000, "User ended session");
    }
    setStatus("idle");
  }, [cleanupMediaAndAudio]);

  useEffect(() => {
    return () => {
      endSession();
    };
  }, [endSession]);

  const playPcmChunk = useCallback((base64Audio) => {
    if (!outputCtxRef.current) {
      outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
    }
    const ctx = outputCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch((err) => {
        console.debug("Output AudioContext resume skipped:", err);
      });
    }

    const float32 = base64ToFloat32(base64Audio);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;
    activeSourcesRef.current.push(source);

    setStatus("speaking");
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0 && wsRef.current?.readyState === WebSocket.OPEN) {
        setStatus("listening");
      }
    };
  }, []);

  const startSession = async () => {
    if (wsRef.current) return;

    manualCloseRef.current = false;
    setErrorMsg("");
    setStatus("connecting");

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        streamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        inputCtxRef.current = inputCtx;

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const float32 = e.inputBuffer.getChannelData(0);
          const pcm16 = floatTo16BitPCM(float32);
          ws.send(JSON.stringify({ type: "audio", data: uint8ToBase64(pcm16) }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
        setStatus("listening");
      } catch (err) {
        console.error("Microphone setup failed:", err);
        setErrorMsg("Microphone permission denied or unavailable.");
        setStatus("error");
        cleanupMediaAndAudio();
        wsRef.current = null;
        ws.close(1008, "Mic error");
      }
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "status") {
        setStatus(msg.status);
      } else if (msg.type === "audio") {
        playPcmChunk(msg.data);
      } else if (msg.type === "interrupted") {
        stopPlayback();
        setStatus("listening");
      } else if (msg.type === "text") {
        setTranscript((prev) => [...prev, { role: "SLT Agent", text: msg.data }]);
      } else if (msg.type === "error") {
        setErrorMsg(msg.message || "Backend Live API error.");
        setStatus("error");
      }
    };

    ws.onclose = (event) => {
      cleanupMediaAndAudio();
      wsRef.current = null;
      if (!manualCloseRef.current) {
        setStatus("error");
        setErrorMsg(
          event.reason
            ? `Disconnected (${event.code}): ${event.reason}`
            : `Connection to ${WS_URL} closed (${event.code}). Confirm uvicorn is running.`
        );
      } else {
        setStatus("idle");
      }
    };

    ws.onerror = () => {
      console.error("WebSocket error connecting to", WS_URL);
    };
  };

  const sendText = (e) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
    setTranscript((prev) => [...prev, { role: "You", text: trimmed }]);
    setTextInput("");
  };

  const isActive = status === "connecting" || status === "listening" || status === "speaking";

  return (
    <div className="app">
      <header className="header">
        <span className="badge">SLT AI GRANT • PHASE 1</span>
        <h1>SLT Voice Agent</h1>
        <p className="subtitle">Active real-time casual conversation</p>
      </header>

      <main className="center-stage">
        <button
          type="button"
          className={`orb ${status}`}
          onClick={isActive ? endSession : startSession}
          title={isActive ? "End session" : "Start voice session"}
        >
          <span className="orb-core" />
        </button>
        <div className="status-label">
          {status === "idle" && "Click the orb to start talking"}
          {status === "connecting" && "Connecting to Gemini Live..."}
          {status === "listening" && "Listening... speak naturally"}
          {status === "speaking" && "Agent speaking... (interrupt anytime)"}
          {status === "error" && (errorMsg || "Connection failed — click orb to retry")}
        </div>
      </main>

      <section className="transcript-panel">
        <div className="transcript-log">
          {transcript.length === 0 ? (
            <p className="empty">Live notes and text messages appear here.</p>
          ) : (
            transcript.map((item, i) => (
              <div key={i} className={`msg ${item.role === "You" ? "user" : "agent"}`}>
                <strong>{item.role}:</strong> {item.text}
              </div>
            ))
          )}
        </div>
        {isActive && (
          <form className="text-bar" onSubmit={sendText}>
            <input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Or type a message to the agent..."
            />
            <button type="submit">Send</button>
          </form>
        )}
      </section>
    </div>
  );
}
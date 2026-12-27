"use client";

import { useEffect } from "react";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { RATES, pauseSpeech, resumeSpeech, setSpeechRate, skipSpeech, stopSpeech, useSpeech } from "./speech";

/** The player, shown while a post is being read aloud. */
export default function ListenBar() {
  const { status, message, rate } = useSpeech();
  const playing = status === "playing";

  useEffect(() => {
    // Voices load in the background after the first ask; have them ready.
    window.speechSynthesis.getVoices();
    // Some browsers keep talking after the page has gone.
    window.addEventListener("pagehide", stopSpeech);
    return () => {
      window.removeEventListener("pagehide", stopSpeech);
      stopSpeech();
    };
  }, []);

  if (status === "off") return null;

  return (
    <div className="reading-float listen-bar" role="toolbar" aria-label="Listen to this post">
      <button type="button" className="reading-toggle" aria-label="Previous paragraph" title="Previous paragraph" onClick={() => skipSpeech(-1)}>
        <SkipBack size={14} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="reading-toggle"
        aria-label={playing ? "Pause" : "Play"}
        title={playing ? "Pause" : "Play"}
        onClick={playing ? pauseSpeech : resumeSpeech}
      >
        {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
      </button>
      <button type="button" className="reading-toggle" aria-label="Next paragraph" title="Next paragraph" onClick={() => skipSpeech(1)}>
        <SkipForward size={14} aria-hidden="true" />
      </button>
      <select aria-label="Speed" value={rate} onChange={(event) => setSpeechRate(Number(event.target.value))}>
        {RATES.map((value) => (
          <option key={value} value={value}>{value}×</option>
        ))}
      </select>
      <button type="button" className="reading-toggle" aria-label="Stop listening" title="Stop listening" onClick={stopSpeech}>
        <X size={14} aria-hidden="true" />
      </button>
      <span className="listen-message" role="status">{message}</span>
    </div>
  );
}

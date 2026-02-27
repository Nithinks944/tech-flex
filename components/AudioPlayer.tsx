"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type AudioPlayerProps = {
  text: string;
};

export default function AudioPlayer({ text }: AudioPlayerProps) {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");
  const [rate, setRate] = useState<number>(1);
  const [pitch, setPitch] = useState<number>(1);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const isSupported = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  const selectedVoice = useMemo(
    () => voices.find((voice) => voice.name === selectedVoiceName),
    [voices, selectedVoiceName]
  );

  useEffect(() => {
    if (!isSupported) {
      setError("Speech synthesis is not supported in this browser.");
      return;
    }

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
      if (!selectedVoiceName && availableVoices.length > 0) {
        setSelectedVoiceName(availableVoices[0].name);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [isSupported, selectedVoiceName]);

  useEffect(() => {
    if (!isSupported) return;

    if (utteranceRef.current) {
      utteranceRef.current.rate = rate;
      utteranceRef.current.pitch = pitch;
      if (selectedVoice) utteranceRef.current.voice = selectedVoice;
    }
  }, [isSupported, rate, pitch, selectedVoice]);

  const speak = () => {
    if (!isSupported) return;
    if (!text.trim()) {
      setError("No text available to speak.");
      return;
    }

    setError("");
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setError("Unable to play speech for this text.");
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const pause = () => {
    if (!isSupported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  const resume = () => {
    if (!isSupported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  };

  const stop = () => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  if (!isSupported) {
    return (
      <Card className="rounded-xl border border-border p-4 shadow-sm">
        <p className="text-sm text-red-500">Speech synthesis is not supported in this browser.</p>
      </Card>
    );
  }

  return (
    <Card className="space-y-4 rounded-xl border border-border p-4 shadow-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm font-medium text-foreground">
          Voice
          <select
            className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            value={selectedVoiceName}
            onChange={(event) => setSelectedVoiceName(event.target.value)}
          >
            {voices.map((voice) => (
              <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-foreground">
          Speed: {rate.toFixed(1)}x
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
            className="mt-2 w-full"
          />
        </label>
      </div>

      <label className="block text-sm font-medium text-foreground">
        Pitch: {pitch.toFixed(1)}
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={pitch}
          onChange={(event) => setPitch(Number(event.target.value))}
          className="mt-2 w-full"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <Button onClick={speak} disabled={!text.trim()}>
          Speak
        </Button>
        <Button variant="outline" onClick={pause} disabled={!isSpeaking || isPaused}>
          Pause
        </Button>
        <Button variant="outline" onClick={resume} disabled={!isPaused}>
          Resume
        </Button>
        <Button variant="outline" onClick={stop} disabled={!isSpeaking && !isPaused}>
          Stop
        </Button>
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}
    </Card>
  );
}

import {useCallback, useEffect, useRef, useState} from 'react';

export default function useInvitationMusic() {
  const player = useRef(null);
  const [playing, setPlaying] = useState(false);

  const release = useCallback(() => {
    const current = player.current;
    if (!current) return;
    player.current = null;
    clearTimeout(current.pauseTimer);
    current.request.abort();
    current.context.close().catch(() => {});
  }, []);
  useEffect(() => release, [release]);

  // Unlock audio on the actual tap. Decoding alone never starts playback.
  const prepare = useCallback(() => {
    if (player.current) return player.current;
    let context;
    try {
      context = new AudioContext();
    } catch {
      return null;
    }
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
    const request = new AbortController();
    const current = {context, gain, request, started: false, active: false};
    player.current = current;
    current.finish = () => {
      if (player.current !== current) return;
      release();
      setPlaying(false);
    };
    current.ready = Promise.all([
      context.resume(),
      fetch('/invitation-music.mp3', {signal: request.signal})
        .then(response => {
          if (!response.ok) throw new Error('Music unavailable');
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
    ]).then(([, buffer]) => buffer).catch(current.finish);
    return current;
  }, [release]);

  const play = useCallback(async () => {
    const current = player.current;
    if (!current || current.active) return;
    current.active = true;
    setPlaying(true);
    clearTimeout(current.pauseTimer);
    const {context, gain} = current;
    if (current.started) {
      context.resume().catch(current.finish);
      gain.gain.setTargetAtTime(.45, context.currentTime, .15);
      return;
    }
    const buffer = await current.ready;
    if (player.current !== current || !current.active || current.started) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.onended = current.finish;
    current.started = true;
    source.start();
    gain.gain.setTargetAtTime(.45, context.currentTime, .65);
  }, []);

  function toggle() {
    const current = prepare();
    if (!current) return;
    if (!current.active) return play();
    current.active = false;
    setPlaying(false);
    if (!current.started) return;
    const {context, gain} = current;
    gain.gain.setTargetAtTime(0, context.currentTime, .035);
    current.pauseTimer = setTimeout(() => context.suspend().catch(current.finish), 200);
  }

  return {prepare, play, playing, toggle};
}

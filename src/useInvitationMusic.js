import {useCallback, useEffect, useRef, useState} from 'react';

// On a slow connection (2G/3G, under 2.5 Mb/s or Data Saver) the music waits for the hand-over to the page before it
// downloads, so it never competes with the pictures the guest is about to see.
const slowConnection = () => {
  const connection = navigator.connection;
  if (!connection) return false;
  return connection.saveData || /(^|-)(2g|3g)$/.test(connection.effectiveType || '') ||
    (connection.downlink > 0 && connection.downlink < 2.5);
};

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
    const resumed = context.resume();
    // Low priority: the music must never hold up the pictures the guest is about to see.
    current.download = () => current.ready ??= Promise.all([
      resumed,
      fetch('/invitation-music.mp3', {signal: request.signal, priority: 'low'})
        .then(response => {
          if (!response.ok) throw new Error('Music unavailable');
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
    ]).then(([, buffer]) => buffer).catch(current.finish);
    if (!slowConnection()) current.download();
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
    const buffer = await current.download();
    if (player.current !== current || !current.active || current.started) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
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

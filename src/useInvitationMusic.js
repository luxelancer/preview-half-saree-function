import {useCallback, useEffect, useRef, useState} from 'react';

// On a slow connection (2G/3G, under 2.5 Mb/s or Data Saver) the music waits for the hand-over to the page before it
// downloads, so it never competes with the pictures the guest is about to see.
const slowConnection = () => {
  const connection = navigator.connection;
  if (!connection) return false;
  return connection.saveData || /(^|-)(2g|3g)$/.test(connection.effectiveType || '') ||
    (connection.downlink > 0 && connection.downlink < 2.5);
};

// Blend the sustained ending into the opening once, before starting the source.
// Subsequent passes skip the intro samples already heard in the overlap.
function prepareLoop(buffer) {
  const start = Math.round(.07 * buffer.sampleRate);
  const overlap = Math.round(.18 * buffer.sampleRate);
  if (buffer.length < start + 2 * overlap) return 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    const tail = samples.length - overlap;
    for (let i = 0; i < overlap; i++) {
      const mix = (1 - Math.cos(Math.PI * i / (overlap - 1))) / 2;
      samples[tail + i] = samples[tail + i] * (1 - mix) + samples[start + i] * mix;
    }
  }
  return (start + overlap) / buffer.sampleRate;
}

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
    const current = {context, gain, request, started: false, enabled: false, active: false};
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
      fetch('/invitation-music.mp3?v=4614d763', {signal: request.signal, priority: 'low'})
        .then(response => {
          if (!response.ok) throw new Error('Music unavailable');
          return response.arrayBuffer();
        })
        .then(data => context.decodeAudioData(data))
    ]).then(([, buffer]) => buffer).catch(current.finish);
    if (!slowConnection()) current.download();
    return current;
  }, [release]);

  // Keep the guest's choice separate from temporary pauses while away.
  const syncPlayback = useCallback(async (event) => {
    const current = player.current;
    if (!current) return;
    const {context, gain} = current;
    if (event?.type === 'pagehide') current.away = true;
    if (event?.type === 'pageshow') current.away = false;
    if (current.away || event?.type === 'blur' ||
        document.visibilityState !== 'visible' || !document.hasFocus()) {
      current.active = false;
      clearTimeout(current.pauseTimer);
      gain.gain.cancelScheduledValues(0);
      gain.gain.value = 0;
      context.suspend().catch(current.finish);
      return;
    }
    if (!current.enabled || current.active) return;
    current.active = true;
    clearTimeout(current.pauseTimer);
    context.resume().catch(current.finish);
    if (current.started) {
      gain.gain.setTargetAtTime(.45, context.currentTime, .15);
      return;
    }
    const buffer = await current.download();
    if (player.current !== current || !current.active || current.started) return;
    const source = context.createBufferSource();
    source.loopStart = prepareLoop(buffer);
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    current.started = true;
    source.start();
    gain.gain.setTargetAtTime(.45, context.currentTime, .65);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const options = {signal: controller.signal};
    document.addEventListener('visibilitychange', syncPlayback, options);
    for (const type of ['focus', 'blur', 'pageshow', 'pagehide']) {
      window.addEventListener(type, syncPlayback, options);
    }
    return () => {
      controller.abort();
      release();
    };
  }, [release, syncPlayback]);

  const play = useCallback(() => {
    if (!player.current) return;
    player.current.enabled = true;
    setPlaying(true);
    return syncPlayback();
  }, [syncPlayback]);

  function toggle() {
    const current = prepare();
    if (!current) return;
    if (!current.enabled) return play();
    current.enabled = false;
    current.active = false;
    setPlaying(false);
    if (!current.started) return;
    const {context, gain} = current;
    gain.gain.setTargetAtTime(0, context.currentTime, .035);
    current.pauseTimer = setTimeout(() => context.suspend().catch(current.finish), 200);
  }

  return {prepare, play, playing, toggle};
}

import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';

export function useWelcomeMotion() {
  const [reduceMotion, setReduceMotion] = useState(true);
  const [reader, setReader] = useState(true);
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    let mounted = true;
    let motionUpdated = false;
    let readerUpdated = false;
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      motionUpdated = true;
      setReduceMotion(value);
    });
    const assistive = AccessibilityInfo.addEventListener('screenReaderChanged', value => {
      readerUpdated = true;
      setReader(value);
    });
    const state = AppState.addEventListener('change', value => setActive(value === 'active'));
    setActive(AppState.currentState === 'active');
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !motionUpdated) setReduceMotion(value);
    }).catch(() => {});
    void AccessibilityInfo.isScreenReaderEnabled().then(value => {
      if (mounted && !readerUpdated) setReader(value);
    }).catch(() => {});
    return () => { mounted = false; motion.remove(); assistive.remove(); state.remove(); };
  }, []);
  return { reduceMotion, active, autoAdvance: active && !reduceMotion && !reader };
}

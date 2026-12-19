import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

const SEEN_KEY = "splash_seen";
const DURATION = 1200;

const alreadySeen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return true;
  }
};

/** A short splash over the app, once per visit. The app loads underneath it. */
export const Preloader = () => {
  const reducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState(() => !alreadySeen());

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      setIsVisible(false);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        // Storage blocked: the splash simply shows again next time.
      }
    }, DURATION);
    return () => clearTimeout(timer);
  }, [isVisible]);

  return (
    <AnimatePresence>
      {isVisible && !reducedMotion && (
        <motion.div
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gradient-to-br from-divine-light to-divine-blue"
        >
          <motion.img
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 10 }}
            src="/images/Frame.svg"
            alt="Practical Faith"
            className="w-[350px] h-[70px]"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

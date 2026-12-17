import { useEffect } from 'react';

export const useAntiDevTools = () => {
  useEffect(() => {
    if (import.meta.env.DEV) {
      return;
    }

    const isMobileDevice = () => {
      if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
      const ua = navigator.userAgent || navigator.vendor || window.opera || '';
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i.test(ua);
      const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
      return isMobileUA || (isTouch && window.innerWidth <= 1024);
    };

    if (isMobileDevice()) {
      return;
    }

    // Chặn chuột phải và phím tắt mở DevTools (không dùng vòng lặp debugger gây giật lag hay bẫy resize gây out nhầm)
    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      if (
        e.keyCode === 123 ||
        e.key === 'F12' ||
        (e.ctrlKey &&
          e.shiftKey &&
          (e.keyCode === 73 ||
            e.keyCode === 74 ||
            e.keyCode === 67 ||
            ['I', 'J', 'C', 'i', 'j', 'c'].includes(e.key))) ||
        (e.ctrlKey && (e.keyCode === 85 || e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
};

export default useAntiDevTools;

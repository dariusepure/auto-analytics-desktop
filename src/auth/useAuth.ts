import { useState, useEffect } from 'react';
import { User, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { auth } from '../firebase';

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    return localStorage.getItem('auto_analytics_guest_mode') === 'true';
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setIsGuest(false);
        localStorage.removeItem('auto_analytics_guest_mode');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const continueAsGuest = async () => {
    try {
      // Sign in anonymously in Firebase or fallback to local offline mode
      await signInAnonymously(auth);
      setIsGuest(true);
      localStorage.setItem('auto_analytics_guest_mode', 'true');
    } catch (e) {
      // If offline without internet, still allow guest mode locally
      setIsGuest(true);
      localStorage.setItem('auto_analytics_guest_mode', 'true');
    }
  };

  const exitGuestMode = () => {
    setIsGuest(false);
    localStorage.removeItem('auto_analytics_guest_mode');
  };

  return {
    currentUser,
    isGuest,
    loading,
    continueAsGuest,
    exitGuestMode
  };
}

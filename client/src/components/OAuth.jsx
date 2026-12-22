import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { signInSuccess, signInFailure } from '../redux/user/userSlice';
import { useNavigate } from 'react-router-dom';
import { GoogleAuthProvider, signInWithPopup, getAuth } from 'firebase/auth';
import { BsGoogle, BsFacebook, BsInstagram } from 'react-icons/bs';
import { app, isFirebaseConfigured } from '../firebase';
import { apiClient, getBackendUrl } from '../lib/apiClient';

const btn = 'w-full flex items-center justify-center gap-3 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-surface dark:bg-surface-dark text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 shadow-sm hover:shadow-md';

export default function OAuth() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [providers, setProviders] = useState({ google: isFirebaseConfigured, facebook: false, instagram: false });

  useEffect(() => {
    apiClient.get('/api/auth/providers')
      .then((p) => setProviders({ google: Boolean(p.google && isFirebaseConfigured), facebook: Boolean(p.facebook), instagram: Boolean(p.instagram) }))
      .catch(() => {});
  }, []);

  const handleGoogleClick = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(getAuth(app), provider);
      const idToken = await result.user.getIdToken();
      const data = await apiClient.post('/api/auth/google', { idToken });
      dispatch(signInSuccess(data));
      navigate('/ai-workspace');
    } catch (error) {
      dispatch(signInFailure(error.message || 'Google sign-in failed'));
    }
  };

  if (!providers.google && !providers.facebook && !providers.instagram) return null;
  return (
    <div className='space-y-3'>
      {providers.google && (
        <button type='button' onClick={handleGoogleClick} id='google-oauth-btn' className={btn}>
          <BsGoogle className='w-4 h-4 text-primary-600 dark:text-primary-400' /> Continue with Google
        </button>
      )}
      {providers.facebook && (
        <a href={`${getBackendUrl()}/api/auth/meta`} id='facebook-oauth-btn' className={btn}>
          <BsFacebook className='w-4 h-4 text-blue-600' /> Continue with Facebook
        </a>
      )}
      {providers.instagram && (
        <a href={`${getBackendUrl()}/api/auth/instagram`} id='instagram-oauth-btn' className={btn}>
          <BsInstagram className='w-4 h-4 text-pink-600' /> Continue with Instagram
        </a>
      )}
    </div>
  );
}

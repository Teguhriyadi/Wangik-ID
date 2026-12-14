import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, Mail, User, ShieldCheck, KeyRound, ArrowLeft } from 'lucide-react';
import { User as UserType } from '../types';
import { useAuthStore } from '../store';
import { apiService } from '../services/apiService';
import Swal from 'sweetalert2';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserType) => void;
}

type AuthStep = 'login_register' | 'forgot_email' | 'forgot_otp' | 'forgot_reset';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }: AuthModalProps) {
  const { login, register } = useAuthStore();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password states
  const [authStep, setAuthStep] = useState<AuthStep>('login_register');
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Lock background body and html scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;

      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');

      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        document.body.classList.remove('modal-open');
        document.documentElement.classList.remove('modal-open');
      };
    } else {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    }
  }, [isOpen]);

  // Reset states when the modal is closed/opened
  React.useEffect(() => {
    if (isOpen) {
      setIsLogin(true);
      setEmail('');
      setPassword('');
      setName('');
      setError('');
      setLoading(false);
      setAuthStep('login_register');
      setForgotEmail('');
      setOtpInput('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [isOpen]);

  const handleBackToLogin = () => {
    setAuthStep('login_register');
    setError('');
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!forgotEmail) {
      setError('Harap masukkan email Anda.');
      return;
    }

    setLoading(true);
    try {
      await apiService.auth.forgotPassword(forgotEmail);
      setLoading(false);
      
      Swal.fire({
        icon: 'success',
        title: 'OTP Terkirim',
        text: 'Kode verifikasi OTP telah dikirimkan ke email Anda.',
        confirmButtonColor: '#171717'
      });
      setAuthStep('forgot_otp');
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Gagal mengirim OTP. Pastikan email Anda sudah benar.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otpInput) {
      setError('Harap masukkan 6 digit kode OTP.');
      return;
    }

    setLoading(true);
    try {
      await apiService.auth.verifyOtp(forgotEmail, otpInput);
      setLoading(false);
      setAuthStep('forgot_reset');
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Kode OTP salah atau kedaluwarsa.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!newPassword || !confirmPassword) {
      setError('Harap lengkapi kolom password baru.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password harus minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      await apiService.auth.resetPassword(forgotEmail, otpInput, newPassword);
      setLoading(false);
      Swal.fire({
        icon: 'success',
        title: 'Berhasil',
        text: 'Password Anda berhasil diperbarui. Silakan login kembali.',
        confirmButtonColor: '#171717'
      });
      // Back to login
      setEmail(forgotEmail);
      setPassword('');
      setAuthStep('login_register');
      setIsLogin(true);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Gagal mengubah password.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isLogin) {
      if (!email || !password) {
        setError('Harap isi email/username dan password.');
        setLoading(false);
        return;
      }

      try {
        const userRole = email.toLowerCase() === 'admin' ? 'admin' : 'customer';
        const loggedInUser = await login(email, password, userRole);
        setLoading(false);
        onLoginSuccess(loggedInUser);
        onClose();
      } catch (err: any) {
        setLoading(false);
        setError(err.message || 'Login gagal. Periksa kembali email/username dan password.');
      }
    } else {
      // Register
      if (!name || !email || !password) {
        setError('Harap lengkapi semua kolom pendaftaran.');
        setLoading(false);
        return;
      }
      if (!email.includes('@')) {
        setError('Email tidak valid.');
        setLoading(false);
        return;
      }

      try {
        const newUser = await register(name, email, password, 'customer');
        setLoading(false);
        onLoginSuccess(newUser);
        onClose();
      } catch (err: any) {
        setLoading(false);
        setError(err.message || 'Pendaftaran gagal. Email mungkin sudah terdaftar.');
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="auth-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain">
          {/* Overlay background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative z-10 w-full max-w-md my-auto max-h-[92vh] overflow-y-auto overscroll-contain bg-luxury-cream border border-luxury-gold/20 shadow-2xl rounded-none p-6 sm:p-8"
          >
            {/* Close Button */}
            <button
              id="close-auth-modal"
              onClick={onClose}
              className="absolute top-4 right-4 p-1 hover:bg-luxury-stone transition-colors text-luxury-charcoal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="text-center mb-6">
              <span className="font-serif text-3xl font-semibold tracking-widest text-luxury-charcoal block">
                WANGIK
              </span>
              <span className="text-xs tracking-widest text-luxury-gold uppercase mt-1 block">
                {authStep === 'login_register'
                  ? isLogin ? 'Masuk ke Akun Anda' : 'Buat Akun Baru'
                  : authStep === 'forgot_email'
                  ? 'Pemulihan Password'
                  : authStep === 'forgot_otp'
                  ? 'Verifikasi Kode OTP'
                  : 'Atur Ulang Password'}
              </span>
            </div>

            {error && (
              <div className="p-3 mb-4 bg-red-50 text-red-600 text-xs border-l-2 border-red-500">
                {error}
              </div>
            )}

            {/* Step 1: Login & Register Form */}
            {authStep === 'login_register' && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Masukkan nama"
                        className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                    Email atau Username
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isLogin ? "admin atau email anda" : "nama@email.com"}
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs uppercase tracking-wider text-neutral-500">
                      Password
                    </label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(email);
                          setAuthStep('forgot_email');
                          setError('');
                        }}
                        className="text-[10px] text-luxury-gold hover:underline cursor-pointer bg-transparent border-none"
                      >
                        Lupa Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                    />
                  </div>
                </div>

                <button
                  id="submit-auth"
                  type="submit"
                  disabled={loading}
                  className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white font-medium text-xs uppercase tracking-widest py-3 mt-6 transition-all duration-300 shadow-md flex items-center justify-center gap-2"
                >
                  {loading ? 'Memproses...' : isLogin ? 'Masuk' : 'Daftar Sekarang'}
                </button>
              </form>
            )}

            {/* Step 2: Forgot Password - Enter Email */}
            {authStep === 'forgot_email' && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <p className="text-xs text-neutral-500 leading-relaxed mb-2">
                  Masukkan alamat email Anda yang terdaftar. Kami akan mengirimkan kode OTP sekali pakai untuk verifikasi keamanan akun Anda.
                </p>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white font-medium text-xs uppercase tracking-widest py-3 mt-4 transition-all duration-300 shadow-md"
                >
                  {loading ? 'Mengirim...' : 'Kirim Kode OTP'}
                </button>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="w-full flex items-center justify-center gap-2 text-xs text-neutral-500 hover:text-luxury-gold pt-2 bg-transparent border-none"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Login</span>
                </button>
              </form>
            )}

            {/* Step 3: Forgot Password - Enter OTP */}
            {authStep === 'forgot_otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <p className="text-xs text-neutral-500 leading-relaxed mb-2">
                  Kami telah mengirimkan 6 digit kode OTP ke email <strong className="text-luxury-charcoal">{forgotEmail}</strong>. Silakan masukkan kode tersebut di bawah ini.
                </p>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                    Kode Verifikasi (OTP)
                  </label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Masukkan 6 digit angka"
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold tracking-widest font-mono text-center"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white font-medium text-xs uppercase tracking-widest py-3 mt-4 transition-all duration-300 shadow-md"
                >
                  {loading ? 'Memverifikasi...' : 'Verifikasi OTP'}
                </button>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="text-xs text-luxury-gold hover:underline bg-transparent border-none cursor-pointer"
                  >
                    Kirim Ulang OTP
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="flex items-center gap-1 text-xs text-neutral-500 hover:text-luxury-gold bg-transparent border-none cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Kembali</span>
                  </button>
                </div>
              </form>
            )}

            {/* Step 4: Forgot Password - Reset Password */}
            {authStep === 'forgot_reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <p className="text-xs text-neutral-500 leading-relaxed mb-2">
                  OTP Berhasil diverifikasi. Silakan masukkan password baru Anda untuk akun <strong className="text-luxury-charcoal">{forgotEmail}</strong>.
                </p>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                    Password Baru
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-neutral-500 mb-1">
                    Konfirmasi Password Baru
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password baru"
                      className="w-full bg-luxury-stone border-b border-neutral-200 py-2.5 pl-10 pr-4 text-sm focus:outline-hidden focus:border-luxury-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white font-medium text-xs uppercase tracking-widest py-3 mt-4 transition-all duration-300 shadow-md"
                >
                  {loading ? 'Menyimpan...' : 'Simpan Password Baru'}
                </button>
              </form>
            )}

            {/* Toggle */}
            {authStep === 'login_register' && (
              <div className="mt-6 text-center">
                <button
                  id="toggle-auth-mode"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                  }}
                  className="text-xs text-neutral-500 hover:text-luxury-gold underline underline-offset-4 bg-transparent border-none cursor-pointer"
                >
                  {isLogin ? 'Belum punya akun? Daftar disini' : 'Sudah punya akun? Masuk disini'}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

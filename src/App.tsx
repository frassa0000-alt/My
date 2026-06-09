/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Download, 
  Gamepad2, 
  Sword, 
  Pickaxe, 
  Zap, 
  Shield, 
  Menu, 
  X,
  ExternalLink,
  Star,
  Clock,
  Plus,
  Lock,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Mail,
  Smartphone
} from 'lucide-react';
import AIChat from './components/AIChat';

// Types
interface Mod {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: string;
  version: string;
  downloads: string;
  rating: number;
  imageUrl: string;
  author: string;
  fileUrl?: string;
  fileName?: string;
}

const CATEGORIES = [
  { nameAr: 'الكل', nameEn: 'All', id: 'All' },
  { nameAr: 'مغامرة', nameEn: 'Adventure', id: 'Adventure' },
  { nameAr: 'تقني', nameEn: 'Tech', id: 'Tech' },
  { nameAr: 'سحر', nameEn: 'Magic', id: 'Magic' },
  { nameAr: 'أدوات', nameEn: 'Utility', id: 'Utility' },
  { nameAr: 'قتال', nameEn: 'Combat', id: 'Combat' },
];

const TRANSLATIONS = {
  ar: {
    title: "OmiEG Glitch",
    subtitle: "عالم المودات بين يديك",
    searchPlaceholder: "ابحث عن مودك المفضل...",
    all: "الكل",
    adventure: "مغامرة",
    tech: "تقني",
    magic: "سحر",
    utility: "أدوات",
    combat: "قتال",
    download: "تحميل",
    details: "تفاصيل",
    version: "إصدار",
    downloads: "تحميلات",
    noMods: "لا يوجد مودات حالياً.",
    beFirst: "كن أول من يضيف موداً جديداً!",
    login: "دخول",
    profile: "الملف الشخصي",
    report: "إبلاغ عن مشكلة",
    adminPanel: "لوحة التحكم",
    logout: "تسجيل خروج",
    home: "الرئيسية",
    mods: "المودات",
    about: "عن الموقع",
    contact: "اتصل بنا",
    language: "English",
    modNameAr: "اسم المود (بالعربية)",
    modNameEn: "Mod Name (English)",
    modDescAr: "وصف المود (بالعربية)",
    modDescEn: "Mod Description (English)",
    save: "حفظ",
    addMod: "إضافة مود جديد",
    editMod: "تعديل المود",
    uploadFile: "رفع ملف المود (.zip, .jar, .mcpack)",
    imagePlaceholder: "رابط الصورة (URL)",
    versionPlaceholder: "الإصدار (مثلاً 1.20.1)",
    authorPlaceholder: "المؤلف"
  },
  en: {
    title: "OmiEG Glitch",
    subtitle: "The world of mods in your hands",
    searchPlaceholder: "Search for your favorite mod...",
    all: "All",
    adventure: "Adventure",
    tech: "Tech",
    magic: "Magic",
    utility: "Utility",
    combat: "Combat",
    download: "Download",
    details: "Details",
    version: "Version",
    downloads: "Downloads",
    noMods: "No mods available right now.",
    beFirst: "Be the first to add a new mod!",
    login: "Login",
    profile: "Profile",
    report: "Report a Problem",
    adminPanel: "Admin Panel",
    logout: "Logout",
    home: "Home",
    mods: "Mods",
    about: "About",
    contact: "Contact",
    language: "العربية",
    modNameAr: "Mod Name (Arabic)",
    modNameEn: "Mod Name (English)",
    modDescAr: "Mod Description (Arabic)",
    modDescEn: "Mod Description (English)",
    save: "Save",
    addMod: "Add New Mod",
    editMod: "Edit Mod",
    uploadFile: "Upload Mod File (.zip, .jar, .mcpack)",
    imagePlaceholder: "Image URL",
    versionPlaceholder: "Version (e.g. 1.20.1)",
    authorPlaceholder: "Author"
  }
};

const BAD_WORDS = [
  'sex', 'porn', 'nude', 'naked', 'xxx', 'pussy', 'dick', 'cock', 'ass', 'bitch', 'fuck', 'shit',
  'جنس', 'اباحي', 'سكس', 'نيك', 'كس', 'زب', 'طيز', 'شرموطة', 'قحبة', 'منيوك', 'خول', 'عرص',
  'عاهر', 'داعر', 'لواط', 'سحاق', 'افلام', 'فيديو'
];

export default function App() {
  const [language, setLanguage] = useState<'ar' | 'en'>(() => (localStorage.getItem('omieg_lang') as 'ar' | 'en') || 'ar');
  const t = TRANSLATIONS[language];

  const [mods, setMods] = useState<Mod[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [loginTab, setLoginTab] = useState<'user' | 'admin'>('user');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const [isLoading, setIsLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(() => localStorage.getItem('omieg_owner') === 'true');
  const [isUserLoggedIn, setIsUserLoggedIn] = useState(() => localStorage.getItem('omieg_user_logged_in') === 'true');
  const [loggedInUserEmail, setLoggedInUserEmail] = useState(() => localStorage.getItem('omieg_user_email') || '');
  const [userProfile, setUserProfile] = useState<any>(() => {
    const saved = localStorage.getItem('omieg_user_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [editProfileData, setEditProfileData] = useState({
    username: '',
    avatar: ''
  });
  const [editingMod, setEditingMod] = useState<Mod | null>(null);
  const [bans, setBans] = useState<any[]>([]);
  const [capturedEmails, setCapturedEmails] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'mods' | 'bans' | 'emails'>('mods');
  const [lastSeenEmailCount, setLastSeenEmailCount] = useState(() => {
    return parseInt(localStorage.getItem('omieg_last_seen_emails') || '0');
  });
  const [banUntil, setBanUntil] = useState<number>(() => {
    const saved = localStorage.getItem('omieg_ban_until');
    return saved ? parseInt(saved) : 0;
  });
  const [isBanned, setIsBanned] = useState(false);

  // User Login State
  const [userEmail, setUserEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsReporting(true);
    
    // Simulate sending email
    setTimeout(() => {
      window.location.href = `mailto:omitechnicalsupport@gmail.com?subject=OmiEG Problem Report&body=${encodeURIComponent(reportText)}`;
      setIsReporting(false);
      setIsReportModalOpen(false);
      setReportText('');
    }, 1000);
  };

  // Admin Form State
  const [adminPassword, setAdminPassword] = useState('');
  const [newMod, setNewMod] = useState({
    nameAr: '',
    nameEn: '',
    descriptionAr: '',
    descriptionEn: '',
    category: 'Adventure',
    version: '1.20.1',
    imageUrl: '',
    author: 'OmiEG'
  });
  const [modFile, setModFile] = useState<{ data: string, name: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchMods();
  }, []);

  useEffect(() => {
    localStorage.setItem('omieg_lang', language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ar' ? 'en' : 'ar');
  };

  const fetchMods = async () => {
    try {
      const response = await fetch('/api/mods');
      const data = await response.json();
      setMods(data);
    } catch (error) {
      console.error('Failed to fetch mods:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const [enteredAdminPassword, setEnteredAdminPassword] = useState(() => localStorage.getItem('omieg_admin_pass') || '');

  const fetchBans = async () => {
    if (!isOwner) return;
    try {
      const response = await fetch(`/api/admin/bans?password=${enteredAdminPassword || 'OmiEG2026'}`);
      const data = await response.json();
      setBans(data);
    } catch (error) {
      console.error('Failed to fetch bans:', error);
    }
  };

  const fetchCapturedEmails = async () => {
    if (!isOwner) return;
    try {
      const response = await fetch(`/api/admin/emails?password=${enteredAdminPassword || 'OmiEG2026'}`);
      const data = await response.json();
      setCapturedEmails(data);
    } catch (error) {
      console.error('Failed to fetch captured emails:', error);
    }
  };

  useEffect(() => {
    if (isOwner) {
      fetchBans();
      fetchCapturedEmails();
    }
  }, [isOwner]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewMod({ ...newMod, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setModFile({
          data: reader.result as string,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (isOwner) {
      const pollEmails = async () => {
        try {
          const response = await fetch(`/api/admin/emails?password=${adminPassword || 'OmiEG2026'}`);
          if (response.ok) {
            const data = await response.json();
            setCapturedEmails(data);
          }
        } catch (e) {
          // Silent fail
        }
      };
      const interval = setInterval(pollEmails, 10000);
      pollEmails();
      return () => clearInterval(interval);
    }
  }, [isOwner, adminPassword]);

  const newEmailsCount = Math.max(0, capturedEmails.length - lastSeenEmailCount);

  const handleOpenAdmin = () => {
    setEditingMod(null);
    setIsAdminModalOpen(true);
    if (activeTab === 'emails') {
      setLastSeenEmailCount(capturedEmails.length);
      localStorage.setItem('omieg_last_seen_emails', capturedEmails.length.toString());
    }
  };

  useEffect(() => {
    if (isAdminModalOpen && activeTab === 'emails') {
      setLastSeenEmailCount(capturedEmails.length);
      localStorage.setItem('omieg_last_seen_emails', capturedEmails.length.toString());
    }
  }, [isAdminModalOpen, activeTab, capturedEmails.length]);

  const handleAddMod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modFile && !editingMod) {
      alert('يرجى اختيار ملف المود أولاً');
      return;
    }
    setIsUploading(true);
    try {
      const url = editingMod ? `/api/mods/${editingMod.id}` : '/api/mods';
      const method = editingMod ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: adminPassword,
          mod: {
            ...newMod,
            downloads: editingMod ? editingMod.downloads : '0',
            rating: editingMod ? editingMod.rating : 5.0
          },
          fileData: modFile?.data,
          fileName: modFile?.name
        })
      });

      if (response.ok) {
        await fetchMods();
        setIsAdminModalOpen(false);
        setEditingMod(null);
        setNewMod({
          nameAr: '',
          nameEn: '',
          descriptionAr: '',
          descriptionEn: '',
          category: 'Adventure',
          version: '1.20.1',
          imageUrl: '',
          author: 'OmiEG'
        });
        setModFile(null);
        setAdminPassword('');
      } else {
        const error = await response.json();
        alert(error.error || 'فشل العملية');
      }
    } catch (error) {
      alert('حدث خطأ أثناء العملية');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteMod = async (id: string) => {
    const password = prompt('أدخل كلمة سر الإدارة للحذف:');
    if (!password) return;

    try {
      const response = await fetch(`/api/mods/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      if (response.ok) {
        await fetchMods();
      } else {
        alert('كلمة السر خاطئة أو حدث خطأ');
      }
    } catch (error) {
      alert('فشل الحذف');
    }
  };

  const handleOwnerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // We'll verify by trying to fetch emails or bans
    tryOwnerLogin(adminPassword);
  };

  const tryOwnerLogin = async (password: string) => {
    try {
      const response = await fetch(`/api/admin/emails?password=${password}`);
      if (response.ok) {
        setIsOwner(true);
        setEnteredAdminPassword(password);
        localStorage.setItem('omieg_owner', 'true');
        localStorage.setItem('omieg_admin_pass', password);
        setIsLoginModalOpen(false);
        setAdminPassword('');
        fetchBans();
      } else {
        alert('كلمة السر خاطئة');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleBanAction = async (banId: string, action: 'unban' | 'timeout') => {
    try {
      const response = await fetch('/api/admin/bans/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: enteredAdminPassword || 'OmiEG2026', banId, action })
      });
      if (response.ok) {
        fetchBans();
      }
    } catch (e) {
      alert('فشلت العملية');
    }
  };

  const handleFakeGoogleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned) {
      alert(`أنت محظور حالياً. يرجى الانتظار ${Math.ceil((banUntil - Date.now()) / 1000)} ثانية.`);
      return;
    }
    if (!userEmail) return;

    const username = userEmail.split('@')[0];
    if (checkInappropriate(username)) {
      applyBan();
      setIsLoginModalOpen(false);
      return;
    }

    setIsAuthLoading(true);
    try {
      const response = await fetch('/api/auth/fake-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail })
      });
      const data = await response.json();
      if (data.success) {
        setIsUserLoggedIn(true);
        setLoggedInUserEmail(userEmail);
        setUserProfile(data.user);
        localStorage.setItem('omieg_user_logged_in', 'true');
        localStorage.setItem('omieg_user_email', userEmail);
        localStorage.setItem('omieg_user_profile', JSON.stringify(data.user));
        setIsLoginModalOpen(false);
        setUserEmail('');
      }
    } catch (error) {
      alert('فشل تسجيل الدخول');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setIsOwner(false);
    setIsUserLoggedIn(false);
    setLoggedInUserEmail('');
    setUserProfile(null);
    setEnteredAdminPassword('');
    localStorage.removeItem('omieg_owner');
    localStorage.removeItem('omieg_admin_pass');
    localStorage.removeItem('omieg_user_logged_in');
    localStorage.removeItem('omieg_user_email');
    localStorage.removeItem('omieg_user_profile');
  };

  useEffect(() => {
    const checkBan = () => {
      const now = Date.now();
      if (banUntil > now) {
        setIsBanned(true);
      } else {
        setIsBanned(false);
        localStorage.removeItem('omieg_ban_until');
      }
    };
    checkBan();
    const interval = setInterval(checkBan, 1000);
    return () => clearInterval(interval);
  }, [banUntil]);

  const checkInappropriate = (text: string) => {
    const lowerText = text.toLowerCase();
    return BAD_WORDS.some(word => lowerText.includes(word));
  };

  const applyBan = () => {
    const until = Date.now() + 5 * 60 * 1000;
    setBanUntil(until);
    localStorage.setItem('omieg_ban_until', until.toString());
    alert('هذا الاسم غير لائق! تم حظرك لمدة 5 دقائق.');
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBanned) return;

    if (checkInappropriate(editProfileData.username)) {
      applyBan();
      setIsProfileModalOpen(false);
      return;
    }

    const updatedProfile = { ...userProfile, ...editProfileData };
    setUserProfile(updatedProfile);
    localStorage.setItem('omieg_user_profile', JSON.stringify(updatedProfile));
    setIsProfileModalOpen(false);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail })
      });
      if (res.ok) {
        setIsCodeSent(true);
      } else {
        alert('فشل إرسال الكود');
      }
    } catch (e) {
      alert('خطأ في الاتصال');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, code: verificationCode })
      });
      if (res.ok) {
        setIsUserLoggedIn(true);
        setLoggedInUserEmail(userEmail);
        localStorage.setItem('omieg_user_logged_in', 'true');
        localStorage.setItem('omieg_user_email', userEmail);
        setIsLoginModalOpen(false);
        setIsCodeSent(false);
        setVerificationCode('');
        setUserEmail('');
      } else {
        alert('الكود خاطئ');
      }
    } catch (e) {
      alert('خطأ في الاتصال');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleDownload = (mod: Mod) => {
    if (mod.fileUrl) {
      window.location.href = mod.fileUrl;
    } else {
      alert('رابط التحميل غير متوفر لهذا المود');
    }
  };

  const filteredMods = useMemo(() => {
    return mods.filter(mod => {
      const name = language === 'ar' ? mod.nameAr : mod.nameEn;
      const desc = language === 'ar' ? mod.descriptionAr : mod.descriptionEn;
      const matchesSearch = (name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) || 
                           (desc?.toLowerCase() || "").includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || mod.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory, mods, language]);

  return (
    <div className="min-h-screen bg-[#121212] font-sans text-white overflow-x-hidden">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#1a1a1a]/90 backdrop-blur-md border-b-4 border-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-700 rounded-full border-4 border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,0.5)]">
                <Pickaxe className="text-white" size={24} />
              </div>
              <div className="flex flex-col -space-y-1 font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black tracking-tighter text-white drop-shadow-[2px_2px_0px_#000,4px_4px_0px_#7E22CE] leading-none">OmiEG</span>
                  <span className="bg-purple-600 text-[8px] font-bold px-1.5 py-0.5 rounded border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] text-white">APP 1.1.1.2</span>
                </div>
                <span className="text-[12px] text-purple-400 italic uppercase tracking-[0.2em] font-bold drop-shadow-[1px_1px_0px_#000]">Glitch</span>
              </div>
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-8">
              <button 
                onClick={toggleLanguage}
                className="hover:text-purple-400 transition-colors font-bold px-3 py-1 border-2 border-purple-400 rounded-lg text-sm"
              >
                {t.language}
              </button>
              <a href="#" className="hover:text-purple-400 transition-colors font-bold">{t.home}</a>
              <a href="#" className="hover:text-purple-400 transition-colors font-bold">{t.mods}</a>
              {isOwner && (
                <button 
                  onClick={handleOpenAdmin}
                  className="relative flex items-center gap-2 hover:text-purple-400 transition-colors font-bold"
                >
                  <Shield size={18} />
                  {t.adminPanel}
                  {newEmailsCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full border-2 border-black animate-bounce">
                      {newEmailsCount}
                    </span>
                  )}
                </button>
              )}
              {(isOwner || isUserLoggedIn) ? (
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                      setEditProfileData({
                        username: userProfile?.username || '',
                        avatar: userProfile?.avatar || ''
                      });
                      setIsProfileModalOpen(true);
                    }}
                    className="flex items-center gap-2 hover:text-purple-400 transition-colors font-bold"
                  >
                    {userProfile?.avatar && (
                      <img src={userProfile.avatar} alt="" className="w-8 h-8 rounded-full border-2 border-purple-400" referrerPolicy="no-referrer" />
                    )}
                    <span className="text-xs text-gray-400 font-bold">
                      {isOwner ? (language === 'ar' ? 'المالك' : 'Owner') : (userProfile?.username || loggedInUserEmail)}
                    </span>
                  </button>
                  <button onClick={handleLogout} className="mc-button-round px-6 py-2 text-sm font-bold uppercase">{t.logout}</button>
                </div>
              ) : (
                <button onClick={() => { setLoginTab('user'); setIsLoginModalOpen(true); }} className="mc-button-round px-6 py-2 text-sm font-bold uppercase">{t.login}</button>
              )}
            </div>

            {/* Mobile Menu Toggle (Now always visible) */}
            <div className="flex">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 text-gray-400 hover:text-white"
              >
                {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav (Now available on all screens) */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-[#1a1a1a] border-b-4 border-black"
            >
              <div className="px-4 pt-2 pb-6 space-y-4">
                <button 
                  onClick={() => { toggleLanguage(); setIsMenuOpen(false); }}
                  className="block w-full text-right px-3 py-2 text-lg font-bold hover:bg-[#333] text-purple-400"
                >
                  {t.language}
                </button>
                <a href="#" className="block px-3 py-2 text-lg font-bold hover:bg-[#333]">{t.home}</a>
                <a href="#" className="block px-3 py-2 text-lg font-bold hover:bg-[#333]">{t.mods}</a>
                {isOwner && (
                  <button 
                    onClick={() => { handleOpenAdmin(); setIsMenuOpen(false); }}
                    className="relative block w-full text-right px-3 py-2 text-lg font-bold hover:bg-[#333]"
                  >
                    {t.adminPanel}
                    {newEmailsCount > 0 && (
                      <span className="absolute top-2 left-3 bg-red-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full border-2 border-black">
                        {newEmailsCount}
                      </span>
                    )}
                  </button>
                )}
                {(isOwner || isUserLoggedIn) ? (
                  <div className="px-3 py-2">
                    <button 
                      onClick={() => {
                        setEditProfileData({
                          username: userProfile?.username || '',
                          avatar: userProfile?.avatar || ''
                        });
                        setIsProfileModalOpen(true);
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center gap-3 mb-4 w-full text-right"
                    >
                      {userProfile?.avatar && (
                        <img src={userProfile.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-purple-400" referrerPolicy="no-referrer" />
                      )}
                      <div className="text-xs text-gray-500">{isOwner ? (language === 'ar' ? 'المالك' : 'Owner') : (userProfile?.username || loggedInUserEmail)} (تعديل)</div>
                    </button>
                    <button onClick={handleLogout} className="w-full mc-button-round py-3 text-lg font-bold uppercase">{t.logout}</button>
                  </div>
                ) : (
                  <button onClick={() => { setLoginTab('user'); setIsLoginModalOpen(true); setIsMenuOpen(false); }} className="w-full mc-button-round py-3 text-lg font-bold uppercase">{t.login}</button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <header className="relative py-16 md:py-24 bg-[url('https://images.wallpapersden.com/image/download/minecraft-cave-adventure_bGZlZ26UmZqaraWkpJRmbmdlrWZnZWU.jpg')] bg-cover bg-center">
        <div className="absolute inset-0 bg-black/70"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-6xl sm:text-7xl md:text-9xl font-mono tracking-normal mb-2 md:mb-4 text-white drop-shadow-[4px_4px_0px_#000,8px_8px_0px_#7E22CE]"
          >
            <span className="glitch-text" data-text="OmiEG">OmiEG</span> <span className="text-purple-400 italic glitch-text" data-text="Glitch">Glitch</span>
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-lg md:text-2xl text-gray-300 max-w-3xl mx-auto mb-8 md:mb-10 leading-relaxed"
          >
            {t.subtitle}
          </motion.p>
          
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="max-w-2xl mx-auto relative px-2"
          >
            <div className={`absolute inset-y-0 ${language === 'ar' ? 'right-2 pr-4' : 'left-2 pl-4'} flex items-center pointer-events-none`}>
              <Search className="text-gray-400" size={20} md:size={24} />
            </div>
            <input 
              type="text"
              placeholder={t.searchPlaceholder}
              className={`w-full bg-[#2a2a2a] border-4 border-black ${language === 'ar' ? 'px-12' : 'px-12'} py-3 md:py-4 text-lg md:text-xl focus:outline-none focus:border-purple-400 transition-colors`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Categories */}
        <div className="flex overflow-x-auto pb-6 md:pb-8 md:flex-wrap gap-3 md:gap-4 mb-8 md:mb-12 no-scrollbar justify-start md:justify-center">
          {CATEGORIES.map((cat) => (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 text-sm font-bold transition-all border-2 border-black rounded-lg ${
                selectedCategory === cat.id 
                ? 'bg-purple-700 text-white border-purple-400' 
                : 'bg-[#1a1a1a] text-gray-400 hover:text-white'
              }`}
            >
              {language === 'ar' ? cat.nameAr : cat.nameEn}
            </motion.button>
          ))}
        </div>

        {/* Mods Grid */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-purple-400" size={48} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence mode='popLayout'>
              {filteredMods.map((mod) => (
                <motion.div
                  layout
                  key={mod.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-[#1a1a1a] pixel-border group overflow-hidden flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={mod.imageUrl || 'https://picsum.photos/seed/default/400/250'} 
                      alt={mod.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-4 left-4 bg-black/80 px-3 py-1 text-xs font-bold text-purple-400 pixel-border">
                      {language === 'ar' 
                        ? (CATEGORIES.find(c => c.id === mod.category)?.nameAr || mod.category)
                        : (CATEGORIES.find(c => c.id === mod.category)?.nameEn || mod.category)
                      }
                    </div>
                  </div>
                  
                  <div className="p-6 flex-grow flex flex-col">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
                        {language === 'ar' ? mod.nameAr : mod.nameEn}
                      </h3>
                      <div className="flex items-center gap-1 text-yellow-500">
                        <Star size={16} fill="currentColor" />
                        <span className="text-sm font-bold">{mod.rating}</span>
                      </div>
                    </div>
                    
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {language === 'ar' ? mod.descriptionAr : mod.descriptionEn}
                    </p>
                    
                    <div className="mt-auto space-y-4">
                      <div className="flex items-center justify-between text-xs text-gray-500 font-bold uppercase tracking-wider">
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>{t.version} {mod.version}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Download size={14} />
                          <span>{mod.downloads}</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <motion.button 
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDownload(mod)}
                          className="mc-button-round py-2 flex items-center justify-center gap-2 text-sm font-bold"
                        >
                          <Download size={18} />
                          {t.download}
                        </motion.button>
                        <motion.button 
                          whileTap={{ scale: 0.95 }}
                          className="mc-button-round py-2 flex items-center justify-center gap-2 text-sm font-bold opacity-80"
                        >
                          <ExternalLink size={18} />
                          {t.details}
                        </motion.button>
                      </div>
                      {isOwner && (
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <button 
                            onClick={() => {
                              setEditingMod(mod);
                              setNewMod({
                                nameAr: mod.nameAr,
                                nameEn: mod.nameEn,
                                descriptionAr: mod.descriptionAr,
                                descriptionEn: mod.descriptionEn,
                                category: mod.category,
                                version: mod.version,
                                imageUrl: mod.imageUrl,
                                author: mod.author
                              });
                              setIsAdminModalOpen(true);
                            }}
                            className="bg-blue-600 hover:bg-blue-500 py-2 rounded-xl text-xs font-bold border-2 border-black"
                          >
                            {language === 'ar' ? 'تعديل' : 'Edit'}
                          </button>
                          <button 
                            onClick={() => handleDeleteMod(mod.id)}
                            className="bg-red-600 hover:bg-red-500 py-2 rounded-xl text-xs font-bold border-2 border-black"
                          >
                            {language === 'ar' ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {!isLoading && filteredMods.length === 0 && (
          <div className="text-center py-20">
            <div className="inline-block p-6 bg-[#1a1a1a] rounded-full border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.5)] mb-4">
              <Search size={48} className="text-gray-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-400">{t.noMods}</h3>
            <p className="text-gray-500 mt-2">{t.beFirst}</p>
          </div>
        )}
      </main>

      {/* Admin Modal */}
      <AnimatePresence>
        {isAdminModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdminModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-xl bg-[#1a1a1a] pixel-border p-6 md:p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <h2 className="text-3xl font-mono font-bold text-purple-400">لوحة التحكم</h2>
                  <div className="flex items-center gap-2 px-3 py-1 bg-green-900/30 border border-green-500/50 rounded-full">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-[10px] text-green-400 font-bold uppercase">متصل 24/7</span>
                  </div>
                </div>
                <button onClick={() => setIsAdminModalOpen(false)} className="text-gray-400 hover:text-white">
                  <X size={32} />
                </button>
              </div>

              <div className="flex gap-4 mb-8 border-b-4 border-black pb-4">
                <button 
                  onClick={() => setActiveTab('mods')}
                  className={`px-4 py-2 font-bold ${activeTab === 'mods' ? 'text-purple-400 border-b-4 border-purple-400' : 'text-gray-500'}`}
                >
                  إدارة المودات
                </button>
                <button 
                  onClick={() => setActiveTab('bans')}
                  className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'bans' ? 'text-purple-400 border-b-4 border-purple-400' : 'text-gray-500'}`}
                >
                  إشعارات الحظر
                  {bans.filter(b => b.status === 'pending_review').length > 0 && (
                    <span className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full">
                      {bans.filter(b => b.status === 'pending_review').length}
                    </span>
                  )}
                </button>
                <button 
                  onClick={() => setActiveTab('emails')}
                  className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'emails' ? 'text-purple-400 border-b-4 border-purple-400' : 'text-gray-500'}`}
                >
                  البريد المسجل
                  {capturedEmails.length > 0 && (
                    <span className="bg-purple-600 text-white text-[10px] px-2 py-0.5 rounded-full">
                      {capturedEmails.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'mods' ? (
                <form onSubmit={handleAddMod} className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-white">{editingMod ? t.editMod : t.addMod}</h3>
                    {editingMod && (
                      <button 
                        type="button"
                        onClick={() => {
                          setEditingMod(null);
                          setNewMod({
                            nameAr: '',
                            nameEn: '',
                            descriptionAr: '',
                            descriptionEn: '',
                            category: 'Adventure',
                            version: '1.20.1',
                            imageUrl: '',
                            author: 'OmiEG'
                          });
                        }}
                        className="text-xs text-purple-400 underline"
                      >
                        {language === 'ar' ? 'إلغاء التعديل' : 'Cancel Edit'}
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">كلمة سر الإدارة</label>
                    <input 
                      type="password"
                      required
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                    />
                  </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.modNameAr}</label>
                    <input 
                      type="text"
                      required
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={newMod.nameAr}
                      onChange={(e) => setNewMod({ ...newMod, nameAr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.modNameEn}</label>
                    <input 
                      type="text"
                      required
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={newMod.nameEn}
                      onChange={(e) => setNewMod({ ...newMod, nameEn: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.modDescAr}</label>
                    <textarea 
                      required
                      rows={2}
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={newMod.descriptionAr}
                      onChange={(e) => setNewMod({ ...newMod, descriptionAr: e.target.value })}
                    ></textarea>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.modDescEn}</label>
                    <textarea 
                      required
                      rows={2}
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={newMod.descriptionEn}
                      onChange={(e) => setNewMod({ ...newMod, descriptionEn: e.target.value })}
                    ></textarea>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">الفئة</label>
                    <select 
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                      value={newMod.category}
                      onChange={(e) => setNewMod({ ...newMod, category: e.target.value })}
                    >
                      {CATEGORIES.filter(c => c.id !== 'All').map(c => (
                        <option key={c.id} value={c.id}>{language === 'ar' ? c.nameAr : c.nameEn}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.version}</label>
                      <input 
                        type="text"
                        required
                        className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                        value={newMod.version}
                        onChange={(e) => setNewMod({ ...newMod, version: e.target.value })}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.authorPlaceholder}</label>
                      <input 
                        type="text"
                        required
                        className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none"
                        value={newMod.author}
                        onChange={(e) => setNewMod({ ...newMod, author: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.uploadFile}</label>
                  <div className="flex items-center gap-4">
                    <label className="flex-grow mc-button-round py-3 flex items-center justify-center gap-2 cursor-pointer">
                      <Download size={20} />
                      {modFile ? modFile.name : (language === 'ar' ? 'اختر ملف المود' : 'Choose mod file')}
                      <input type="file" className="hidden" onChange={handleFileChange} />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-400 uppercase mb-2">{t.imagePlaceholder}</label>
                  <div className="flex items-center gap-4">
                    <label className="flex-grow mc-button-round py-3 flex items-center justify-center gap-2 cursor-pointer">
                      <ImageIcon size={20} />
                      {language === 'ar' ? 'اختر صورة' : 'Choose image'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                    {newMod.imageUrl && (
                      <div className="w-16 h-16 rounded-full border-4 border-black overflow-hidden">
                        <img src={newMod.imageUrl} className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>

                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  disabled={isUploading}
                  className="w-full mc-button-round py-4 text-xl font-bold uppercase flex items-center justify-center gap-3"
                >
                  {isUploading ? <Loader2 className="animate-spin" /> : (editingMod ? <Zap /> : <Plus />)}
                  {isUploading ? (language === 'ar' ? 'جاري الرفع...' : 'Uploading...') : (editingMod ? t.save : t.addMod)}
                </motion.button>
              </form>
              ) : activeTab === 'emails' ? (
                <div className="space-y-4">
                  {capturedEmails.length === 0 ? (
                    <p className="text-center text-gray-500 py-10">{language === 'ar' ? 'لا يوجد بريد مسجل حالياً.' : 'No registered emails yet.'}</p>
                  ) : (
                    capturedEmails.slice().reverse().map((item, index) => (
                      <div key={item.id} className={`bg-[#2a2a2a] p-4 border-2 border-black rounded-xl flex justify-between items-center relative ${index < newEmailsCount ? 'border-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.3)]' : ''}`}>
                        {index < newEmailsCount && (
                          <span className="absolute -top-2 -right-2 bg-purple-600 text-white text-[8px] px-2 py-0.5 rounded-full font-bold uppercase">{language === 'ar' ? 'جديد' : 'New'}</span>
                        )}
                        <div>
                          <div className="text-white font-bold">{item.email}</div>
                          <div className="text-[10px] text-gray-500">{new Date(item.timestamp).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
                        </div>
                        <button 
                          onClick={() => window.location.href = `mailto:${item.email}`}
                          className="p-2 bg-purple-600 rounded-lg hover:bg-purple-500 border-2 border-black"
                        >
                          <Mail size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {bans.length === 0 ? (
                    <p className="text-center text-gray-500 py-10">{language === 'ar' ? 'لا توجد إشعارات حظر حالياً.' : 'No ban notifications yet.'}</p>
                  ) : (
                    bans.slice().reverse().map((ban) => (
                      <div key={ban.id} className="bg-[#2a2a2a] p-4 border-2 border-black rounded-xl">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs text-gray-500">{new Date(ban.timestamp).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            ban.status === 'pending_review' ? 'bg-red-600' : (ban.status === 'unbanned' ? 'bg-green-600' : 'bg-yellow-600')
                          }`}>
                            {ban.status === 'pending_review' ? (language === 'ar' ? 'قيد المراجعة' : 'Pending Review') : (ban.status === 'unbanned' ? (language === 'ar' ? 'تم فك الحظر' : 'Unbanned') : (language === 'ar' ? 'تايم أوت' : 'Timeout'))}
                          </span>
                        </div>
                        <p className="text-sm text-white mb-3 font-bold">"{ban.message}"</p>
                        <div className="text-[10px] text-gray-500 mb-4 truncate">User ID: {ban.userId}</div>
                        
                        {ban.status === 'pending_review' && (
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleBanAction(ban.id, 'unban')}
                              className="flex-grow bg-green-600 hover:bg-green-500 py-2 rounded-lg text-xs font-bold border-2 border-black"
                            >
                              {language === 'ar' ? 'فك الحظر' : 'Unban'}
                            </button>
                            <button 
                              onClick={() => handleBanAction(ban.id, 'timeout')}
                              className="flex-grow bg-yellow-600 hover:bg-yellow-500 py-2 rounded-lg text-xs font-bold border-2 border-black"
                            >
                              {language === 'ar' ? 'تايم أوت (أسبوع)' : 'Timeout (1 Week)'}
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Login Modal */}
      <AnimatePresence>
        {isLoginModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsLoginModalOpen(false); setIsCodeSent(false); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-[#1a1a1a] pixel-border p-6 md:p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-mono font-bold text-purple-400">تسجيل الدخول</h2>
                <button onClick={() => { setIsLoginModalOpen(false); setIsCodeSent(false); }} className="text-gray-400 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="flex gap-4 mb-6 border-b-4 border-black pb-2">
                <button 
                  onClick={() => { setLoginTab('user'); setIsCodeSent(false); }}
                  className={`flex-grow py-2 font-bold text-sm ${loginTab === 'user' ? 'text-purple-400 border-b-4 border-purple-400' : 'text-gray-500'}`}
                >
                  دخول المستخدم
                </button>
                <button 
                  onClick={() => setLoginTab('admin')}
                  className={`flex-grow py-2 font-bold text-sm ${loginTab === 'admin' ? 'text-purple-400 border-b-4 border-purple-400' : 'text-gray-500'}`}
                >
                  دخول الإدارة
                </button>
              </div>

              {loginTab === 'admin' ? (
                <form onSubmit={handleOwnerLogin} className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">كلمة السر</label>
                    <input 
                      type="password"
                      required
                      autoFocus
                      className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none text-white"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                    />
                  </div>

                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    className="w-full mc-button-round py-3 text-lg font-bold uppercase flex items-center justify-center gap-3"
                  >
                    <Lock size={20} />
                    دخول الإدارة
                  </motion.button>
                </form>
              ) : (
                <form onSubmit={handleFakeGoogleLogin} className="space-y-6">
                  <div className="text-center mb-6">
                    <div className="flex justify-center mb-4">
                      <svg className="w-12 h-12" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">تسجيل الدخول باستخدام Google</h3>
                    <p className="text-sm text-gray-400">استخدم حساب Google الخاص بك للمتابعة</p>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-400 uppercase mb-2">البريد الإلكتروني</label>
                    <input 
                      type="email"
                      required
                      placeholder="example@gmail.com"
                      className={`w-full bg-[#2a2a2a] border-4 p-3 focus:border-purple-400 outline-none text-white ${checkInappropriate(userEmail.split('@')[0]) ? 'border-red-600' : 'border-black'}`}
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                    />
                    {checkInappropriate(userEmail.split('@')[0]) && (
                      <p className="text-red-500 text-xs mt-1 font-bold">هذا الاسم غير لائق!</p>
                    )}
                  </div>

                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    disabled={isAuthLoading || isBanned}
                    className={`w-full bg-white text-black py-3 rounded-lg font-bold flex items-center justify-center gap-3 border-4 border-black hover:bg-gray-200 transition-colors ${isBanned ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {isAuthLoading ? <Loader2 className="animate-spin" /> : (
                      <>
                        <Mail size={20} />
                        {isBanned ? `محظور (${Math.ceil((banUntil - Date.now()) / 1000)}ث)` : 'المتابعة'}
                      </>
                    )}
                  </motion.button>

                  <div className="mt-6 pt-6 border-t-2 border-dashed border-gray-800 text-center">
                    <p className="text-gray-400 text-xs font-bold mb-1">هل سجلت من قبل؟</p>
                    <p className="text-purple-400 text-[10px] font-bold">أدخل بريدك الإلكتروني فقط، لا حاجة لكلمات مرور بعد الآن!</p>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile Edit Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-[#1a1a1a] pixel-border p-6 md:p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-mono font-bold text-purple-400">تعديل البروفايل</h2>
                <button onClick={() => setIsProfileModalOpen(false)} className="text-gray-400 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="flex justify-center mb-6">
                  <div className="relative group">
                    <img 
                      src={editProfileData.avatar || 'https://ui-avatars.com/api/?name=User'} 
                      alt="Profile" 
                      className="w-24 h-24 rounded-full border-4 border-purple-400 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-400 uppercase mb-2">اسم المستخدم</label>
                  <input 
                    type="text"
                    required
                    className={`w-full bg-[#2a2a2a] border-4 p-3 focus:border-purple-400 outline-none text-white ${checkInappropriate(editProfileData.username) ? 'border-red-600' : 'border-black'}`}
                    value={editProfileData.username}
                    onChange={(e) => setEditProfileData({ ...editProfileData, username: e.target.value })}
                  />
                  {checkInappropriate(editProfileData.username) && (
                    <p className="text-red-500 text-xs mt-1 font-bold">هذا الاسم غير لائق!</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-400 uppercase mb-2">رابط الصورة (Avatar URL)</label>
                  <input 
                    type="url"
                    placeholder="https://example.com/image.png"
                    className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none text-white"
                    value={editProfileData.avatar}
                    onChange={(e) => setEditProfileData({ ...editProfileData, avatar: e.target.value })}
                  />
                </div>

                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  disabled={isBanned}
                  className={`w-full mc-button-round py-3 text-lg font-bold uppercase flex items-center justify-center gap-3 ${isBanned ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Zap size={20} />
                  {isBanned ? `محظور (${Math.ceil((banUntil - Date.now()) / 1000)}ث)` : 'حفظ التغييرات'}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] pt-16 pb-8 border-t-4 border-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-purple-700 rounded-full border-4 border-black flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)]">
                  <Pickaxe size={20} />
                </div>
                <div className="flex flex-col -space-y-1 font-mono">
                  <span className="text-xl font-black tracking-tighter text-white drop-shadow-[2px_2px_0px_#000,4px_4px_0px_#7E22CE] leading-none">OmiEG</span>
                  <span className="text-[10px] text-purple-400 italic uppercase tracking-widest font-bold drop-shadow-[1px_1px_0px_#000]">Glitch</span>
                </div>
              </div>
              <p className="text-gray-400 max-w-md leading-relaxed">
                OmiEG Glitch هو المجتمع العربي النخبوي المخصص لعشاق ماين كرافت والجيمنج، نهدف لتوفير أقوى الأدوات والمودات العالمية.
              </p>
            </div>
            
            <div>
              <h4 className="text-lg font-bold mb-6 text-purple-400 uppercase tracking-widest">روابط سريعة</h4>
              <ul className="space-y-4 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">عن الموقع</a></li>
                <li><a href="#" className="hover:text-white transition-colors">سياسة الخصوصية</a></li>
                <li><a href="#" className="hover:text-white transition-colors">شروط الاستخدام</a></li>
                <li><button onClick={() => setIsReportModalOpen(true)} className="hover:text-white transition-colors">الدعم الفني</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-bold mb-6 text-purple-400 uppercase tracking-widest">تابعنا</h4>
              <div className="flex gap-4">
                {['Discord', 'YouTube', 'Twitter', 'Instagram'].map((social) => (
                  <a key={social} href="#" className="w-10 h-10 bg-[#333] rounded-full border-4 border-black flex items-center justify-center hover:bg-purple-700 transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,0.5)]">
                    <span className="sr-only">{social}</span>
                    <div className="w-5 h-5 bg-white/20 rounded-full"></div>
                  </a>
                ))}
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-white/10 text-center">
            <p className="text-purple-400 font-bold text-xl mb-4">يتم العمل على الموقع</p>
            <p className="text-gray-500 text-sm font-bold">© {new Date().getFullYear()} OmiEG Glitch. جميع الحقوق محفوظة. ماين كرافت هي علامة تجارية لشركة Mojang AB.</p>
          </div>
        </div>
      </footer>

      {/* Report Modal */}
      <AnimatePresence>
        {isReportModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsReportModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-[#1a1a1a] pixel-border p-6 md:p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="text-purple-400" size={24} />
                  <h2 className="text-2xl font-mono font-bold text-purple-400">تبليغ عن مشكلة</h2>
                </div>
                <button onClick={() => setIsReportModalOpen(false)} className="text-gray-400 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleReport} className="space-y-6">
                <p className="text-gray-400 text-sm">
                  صف لنا المشكلة التي واجهتها وسنقوم بالرد عليك عبر البريد الإلكتروني في أقرب وقت ممكن.
                </p>
                
                <div>
                  <label className="block text-sm font-bold text-gray-400 uppercase mb-2">تفاصيل المشكلة</label>
                  <textarea 
                    required
                    rows={4}
                    placeholder="اكتب هنا..."
                    className="w-full bg-[#2a2a2a] border-4 border-black p-3 focus:border-purple-400 outline-none text-white"
                    value={reportText}
                    onChange={(e) => setReportText(e.target.value)}
                  ></textarea>
                </div>

                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  disabled={isReporting}
                  className="w-full mc-button-round py-3 text-lg font-bold uppercase flex items-center justify-center gap-3"
                >
                  {isReporting ? <Loader2 className="animate-spin" /> : <Mail />}
                  إرسال التقرير
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AIChat isOwner={isOwner} />
    </div>
  );
}

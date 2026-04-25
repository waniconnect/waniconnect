import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send, Paperclip, Smile, Search, Phone, Video,
  MoreVertical, Heart, MessageCircle,
  Settings, LogOut, User,
  Check, CheckCheck, ArrowLeft, X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

const conversations = [
  {
    id: '1',
    name: 'Priya Sharma',
    lastMessage: 'Where have you traveled recently?',
    time: '10:37 AM',
    unread: 0,
    online: true,
    photo: 'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBicmlkZSUyMHBvcnRyYWl0JTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=400',
  },
  {
    id: '2',
    name: 'Rahul Patel',
    lastMessage: 'Would love to know more about you!',
    time: 'Yesterday',
    unread: 2,
    online: false,
    photo: 'https://images.unsplash.com/photo-1766763845727-6970fb9b5295?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBncm9vbSUyMHByb2Zlc3Npb25hbCUyMHBvcnRyYWl0fGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=400',
  },
  {
    id: '3',
    name: 'Ananya Desai',
    lastMessage: 'That sounds amazing 😊',
    time: 'Mon',
    unread: 0,
    online: true,
    photo: 'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB3b21hbiUyMHByb2Zlc3Npb25hbCUyMGhlYWRzaG90fGVufDF8fHx8MTc3NjMyOTQ3N3ww&ixlib=rb-4.1.0&q=80&w=400',
  },
  {
    id: '4',
    name: 'Arjun Singh',
    lastMessage: 'Let\'s catch up sometime!',
    time: 'Sun',
    unread: 1,
    online: false,
    photo: 'https://images.unsplash.com/photo-1649433658557-54cf58577c68?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBtYW4lMjBwcm9mZXNzaW9uYWwlMjBoZWFkc2hvdHxlbnwxfHx8fDE3NzYzNjkzOTF8MA&ixlib=rb-4.1.0&q=80&w=400',
  },
];

const initialMessages = [
  { id: '1', text: 'Hi I saw your profile and would love to connect.', sender: 'other', timestamp: '10:30 AM', read: true },
  { id: '2', text: 'Hello! Thank you for reaching out. Nice to connect with you!', sender: 'me', timestamp: '10:32 AM', read: true },
  { id: '3', text: 'I noticed we have similar interests in travel and reading.', sender: 'other', timestamp: '10:35 AM', read: true },
  { id: '4', text: 'Yes, I love exploring new places. Where have you traveled recently?', sender: 'me', timestamp: '10:37 AM', read: false },
];

export function ChatScreen() {
  const navigate    = useNavigate();
  const { id }      = useParams();

  const [showChat,       setShowChat]       = useState(false);
  const [activeConvo,    setActiveConvo]    = useState(id || '1');
  const [message,        setMessage]        = useState('');
  const [messages,       setMessages]       = useState(initialMessages);
  const [searchConvo,    setSearchConvo]    = useState('');
  const [showLogout,     setShowLogout]     = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const profileMenuRef = useRef(null);

  const currentConvo = conversations.find((c) => c.id === activeConvo) || conversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSend = () => {
    if (!message.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        text: message,
        sender: 'me',
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        read: false,
      },
    ]);
    setMessage('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectConvo = (convoId) => {
    setActiveConvo(convoId);
    setShowChat(true); // on mobile, switch to chat view
  };

  const filteredConvos = conversations.filter((c) =>
    !searchConvo || c.name.toLowerCase().includes(searchConvo.toLowerCase())
  );

  /* ─── render ────────────────────────────────────────────────────────── */
  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 lg:pb-0">

        {/* Top bar */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">Messages</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm">
                {conversations.filter((c) => c.unread > 0).length} unread conversations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  A
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                  <p className="text-xs text-[#6B7280]">Free Plan</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280]">atharva@example.com</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Two-panel: conversation list + active chat */}
        <div className="flex-1 flex min-h-0 overflow-hidden">

          {/* Conversation list — full width on mobile when showChat=false, fixed width on desktop */}
          <div className={`
            bg-white border-r border-[#E5E7EB] flex flex-col flex-shrink-0
            ${showChat ? 'hidden' : 'flex w-full'}
            sm:flex sm:w-72 md:w-80
          `}>
            {/* Search */}
            <div className="p-3 sm:p-4 border-b border-[#E5E7EB]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchConvo}
                  onChange={(e) => setSearchConvo(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-sm text-[#1A1A1A] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] transition-colors"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {filteredConvos.map((convo) => (
                <button
                  key={convo.id}
                  onClick={() => selectConvo(convo.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors border-b border-[#F8F9FB] ${
                    activeConvo === convo.id ? 'bg-[#6C5CE715]' : 'hover:bg-[#F8F9FB]'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <ImageWithFallback
                      src={convo.photo}
                      alt={convo.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                    {convo.online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#22C55E] rounded-full border-2 border-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className={`text-sm truncate ${convo.unread > 0 ? 'font-semibold text-[#1A1A1A]' : 'font-medium text-[#1A1A1A]'}`}>
                        {convo.name}
                      </p>
                      <span className="text-xs text-[#9CA3AF] flex-shrink-0 ml-2">{convo.time}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className={`text-xs truncate ${convo.unread > 0 ? 'text-[#1A1A1A] font-medium' : 'text-[#6B7280]'}`}>
                        {convo.lastMessage}
                      </p>
                      {convo.unread > 0 && (
                        <span className="ml-2 flex-shrink-0 w-5 h-5 bg-[#6C5CE7] text-white text-xs rounded-full flex items-center justify-center">
                          {convo.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active chat — full width on mobile when showChat=true */}
          <div className={`
            flex-1 flex flex-col min-w-0
            ${showChat ? 'flex' : 'hidden'}
            sm:flex
          `}>

            {/* Chat header */}
            <div className="bg-white border-b border-[#E5E7EB] px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Back button — mobile only */}
                <button
                  onClick={() => setShowChat(false)}
                  className="sm:hidden text-[#6B7280] hover:text-[#1A1A1A] transition-colors mr-1"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="relative">
                  <ImageWithFallback
                    src={currentConvo.photo}
                    alt={currentConvo.name}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
                  />
                  {currentConvo.online && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] rounded-full border-2 border-white" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-[#1A1A1A] text-sm">{currentConvo.name}</p>
                  <p className={`text-xs ${currentConvo.online ? 'text-[#22C55E]' : 'text-[#6B7280]'}`}>
                    {currentConvo.online ? 'Online' : 'Last seen recently'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#6C5CE7] transition-colors">
                  <Phone className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>
                <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#6C5CE7] transition-colors">
                  <Video className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>
                <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#6C5CE7] transition-colors">
                  <MoreVertical className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-5 space-y-3" style={{ background: '#F8F9FB' }}>
              {/* Date divider */}
              <div className="flex items-center gap-3 my-2">
                <div className="flex-1 h-px bg-[#E5E7EB]" />
                <span className="text-xs text-[#9CA3AF] px-2">Today</span>
                <div className="flex-1 h-px bg-[#E5E7EB]" />
              </div>

              {messages.map((msg, i) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`flex items-end gap-2 ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'other' && (
                    <ImageWithFallback
                      src={currentConvo.photo}
                      alt={currentConvo.name}
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover flex-shrink-0 mb-1"
                    />
                  )}
                  <div className={`max-w-[75%] sm:max-w-[60%] ${msg.sender === 'me' ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div
                      className={`px-3.5 sm:px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        msg.sender === 'me'
                          ? 'bg-[#6C5CE7] text-white rounded-br-sm'
                          : 'bg-white text-[#1A1A1A] shadow-sm rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <div className={`flex items-center gap-1 mt-1 ${msg.sender === 'me' ? 'flex-row-reverse' : ''}`}>
                      <span className="text-xs text-[#9CA3AF]">{msg.timestamp}</span>
                      {msg.sender === 'me' && (
                        msg.read
                          ? <CheckCheck className="w-3.5 h-3.5 text-[#6C5CE7]" />
                          : <Check className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="bg-white border-t border-[#E5E7EB] px-3 sm:px-6 py-3 sm:py-4 flex-shrink-0">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="hidden sm:flex items-center gap-1">
                  <button className="w-9 h-9 flex items-center justify-center text-[#6B7280] hover:text-[#6C5CE7] transition-colors rounded-full hover:bg-[#F8F9FB]">
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <button className="w-9 h-9 flex items-center justify-center text-[#6B7280] hover:text-[#6C5CE7] transition-colors rounded-full hover:bg-[#F8F9FB]">
                    <Smile className="w-5 h-5" />
                  </button>
                </div>
                {/* Mobile attachment icon */}
                <button className="sm:hidden w-8 h-8 flex items-center justify-center text-[#6B7280] hover:text-[#6C5CE7] transition-colors flex-shrink-0">
                  <Paperclip className="w-4.5 h-4.5" />
                </button>
                <div className="flex-1 bg-[#F8F9FB] rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 border border-[#E5E7EB] focus-within:border-[#6C5CE7] focus-within:ring-1 focus-within:ring-[#6C5CE7] transition-all">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message..."
                    className="w-full bg-transparent border-none outline-none text-sm text-[#1A1A1A] placeholder-[#9CA3AF]"
                  />
                </div>
                <button
                  onClick={handleSend}
                  disabled={!message.trim()}
                  className="w-9 h-9 sm:w-10 sm:h-10 bg-[#6C5CE7] text-white rounded-xl flex items-center justify-center hover:bg-[#5B4CD6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AppNavbar />

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  Stay
                </button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
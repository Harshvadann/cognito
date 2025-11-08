import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Brain, Shield, Upload, Download, History, X, Phone, Mail, MapPin } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export default function Landing() {
  const navigate = useNavigate();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    {
      icon: <Brain />,
      title: 'Context-Aware Chat',
      description: 'Intelligent conversations that understand and remember context throughout your session.',
      color: 'from-purple-400 to-pink-400'
    },
    {
      icon: <Shield />,
      title: 'Privacy First',
      description: 'Your data stays secure. Optional memory toggle gives you full control over conversation history.',
      color: 'from-cyan-400 to-blue-400'
    },
    {
      icon: <Upload />,
      title: 'File Context Upload',
      description: 'Upload PDF, TXT, or DOCX files to provide additional context for more informed responses.',
      color: 'from-green-400 to-emerald-400'
    },
    {
      icon: <History />,
      title: 'Conversation History',
      description: 'Access all your past conversations anytime. Never lose an important discussion.',
      color: 'from-orange-400 to-red-400'
    },
    {
      icon: <Download />,
      title: 'Export Chats',
      description: 'Download your conversations in JSON or TXT format for easy backup and sharing.',
      color: 'from-yellow-400 to-amber-400'
    },
    {
      icon: <MessageSquare />,
      title: 'Smart Responses',
      description: 'Powered by advanced AI models with adjustable temperature and token settings.',
      color: 'from-indigo-400 to-purple-400'
    }
  ];

  return (
    <div className="landing-container" data-testid="landing-page">
      {/* Animated background orbs */}
      <div className="orb orb-1" style={{ transform: `translate(${scrollY * 0.3}px, ${scrollY * 0.2}px)` }} />
      <div className="orb orb-2" style={{ transform: `translate(${-scrollY * 0.2}px, ${scrollY * 0.3}px)` }} />
      <div className="orb orb-3" style={{ transform: `translate(${scrollY * 0.15}px, ${-scrollY * 0.25}px)` }} />
      
      <div className="landing-content">
        <section className="hero-section" style={{ transform: `translateY(${scrollY * 0.5}px)` }}>
          <h1 className="hero-title" data-testid="hero-title">Cognito</h1>
          <p className="hero-tagline" data-testid="hero-tagline">
            <span className="gradient-text">Your privacy-first AI conversational partner</span>
          </p>
          
          <div className="features-grid" data-testid="features-grid">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="feature-card"
                data-testid={`feature-card-${index}`}
                style={{
                  animationDelay: `${index * 0.1}s`,
                  opacity: Math.max(0, 1 - (scrollY - 300) / 500)
                }}
              >
                <div className={`feature-icon bg-gradient-to-br ${feature.color}`}>
                  {feature.icon}
                </div>
                <h3 className="feature-title">
                  <span className={`bg-gradient-to-r ${feature.color} bg-clip-text text-transparent`}>
                    {feature.title}
                  </span>
                </h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>

          <button 
            className="cta-button" 
            onClick={() => navigate('/chat')}
            data-testid="start-chatting-button"
          >
            <span className="cta-text">Let's Explore AI ✨</span>
            <span className="cta-glow"></span>
          </button>
        </section>

        <footer className="footer" data-testid="landing-footer">
          <div className="footer-links">
            <button onClick={() => setAboutOpen(true)} className="footer-link" data-testid="footer-link-about">
              About
            </button>
            <button onClick={() => setPrivacyOpen(true)} className="footer-link" data-testid="footer-link-privacy">
              Privacy
            </button>
            <a href="https://github.com" className="footer-link" data-testid="footer-link-github" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <button onClick={() => setContactOpen(true)} className="footer-link" data-testid="footer-link-contact">
              Contact
            </button>
          </div>
          <p className="footer-copyright">
            © 2025 Cognito. Built for students and developers.
          </p>
        </footer>
      </div>

      {/* About Modal */}
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="modal-content" data-testid="about-modal">
          <DialogHeader>
            <DialogTitle className="modal-title">
              <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                About Cognito
              </span>
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="modal-text">
            <p className="mb-4">
              Cognito is a cutting-edge conversational AI platform designed specifically for students and developers who value their privacy.
            </p>
            <p className="mb-4">
              Our mission is to provide intelligent, context-aware conversations while keeping your data secure and under your control. Unlike other AI assistants, we give you complete transparency and control over your conversation history.
            </p>
            <p className="mb-4">
              Built with modern technologies including React, FastAPI, and MongoDB, Cognito offers:
            </p>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li>Multi-model AI support (OpenAI, Anthropic, Gemini)</li>
              <li>File upload for enhanced context</li>
              <li>Customizable AI parameters</li>
              <li>Conversation export and backup</li>
              <li>Privacy-first architecture</li>
            </ul>
            <p>
              Whether you're working on a coding project, researching a topic, or need a reliable AI assistant, Cognito is here to help.
            </p>
          </DialogDescription>
        </DialogContent>
      </Dialog>

      {/* Privacy Modal */}
      <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
        <DialogContent className="modal-content" data-testid="privacy-modal">
          <DialogHeader>
            <DialogTitle className="modal-title">
              <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                Privacy Policy
              </span>
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="modal-text">
            <h3 className="text-lg font-semibold mb-3 text-purple-400">Your Privacy Matters</h3>
            <p className="mb-4">
              At Cognito, we take your privacy seriously. Here's our commitment to you:
            </p>
            
            <h4 className="font-semibold mb-2 text-cyan-400">Data Storage</h4>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li>All conversations are stored locally in your database</li>
              <li>No data is sold or shared with third parties</li>
              <li>You can delete conversations at any time</li>
            </ul>
            
            <h4 className="font-semibold mb-2 text-cyan-400">AI Interactions</h4>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li>Messages are sent to AI providers only when you chat</li>
              <li>Memory toggle gives you control over context sharing</li>
              <li>File uploads are processed locally first</li>
            </ul>
            
            <h4 className="font-semibold mb-2 text-cyan-400">Your Rights</h4>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li>Export your data anytime in JSON or TXT format</li>
              <li>Delete specific conversations or all data</li>
              <li>Control memory and context settings per conversation</li>
            </ul>
            
            <p className="mt-4 text-sm text-gray-400">
              Last updated: January 2025
            </p>
          </DialogDescription>
        </DialogContent>
      </Dialog>

      {/* Contact Modal */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="modal-content" data-testid="contact-modal">
          <DialogHeader>
            <DialogTitle className="modal-title">
              <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                Contact Us
              </span>
            </DialogTitle>
          </DialogHeader>
          <DialogDescription className="modal-text">
            <p className="mb-6 text-gray-300">
              Have questions, feedback, or need support? We'd love to hear from you!
            </p>
            
            <div className="space-y-4">
              <div className="contact-item">
                <div className="contact-icon bg-gradient-to-br from-cyan-400 to-blue-400">
                  <Phone size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-400 mb-1">Phone</p>
                  <a href="tel:+918319225184" className="text-lg font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">
                    +91 8319225184
                  </a>
                </div>
              </div>
              
              <div className="contact-item">
                <div className="contact-icon bg-gradient-to-br from-purple-400 to-pink-400">
                  <Mail size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-400 mb-1">Email</p>
                  <a href="mailto:support@cognito.ai" className="text-lg font-semibold text-purple-400 hover:text-purple-300 transition-colors">
                    support@cognito.ai
                  </a>
                </div>
              </div>
              
              <div className="contact-item">
                <div className="contact-icon bg-gradient-to-br from-green-400 to-emerald-400">
                  <MapPin size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-400 mb-1">Address</p>
                  <p className="text-lg font-semibold text-green-400">
                    Available for remote consultations
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 rounded-lg border border-cyan-500/20">
              <p className="text-sm text-gray-300">
                <span className="font-semibold text-cyan-400">Business Hours:</span><br />
                Monday - Friday: 9:00 AM - 6:00 PM IST<br />
                Saturday: 10:00 AM - 4:00 PM IST<br />
                Sunday: Closed
              </p>
            </div>
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
}
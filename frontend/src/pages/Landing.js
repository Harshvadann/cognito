import { useNavigate } from 'react-router-dom';
import { MessageSquare, Brain, Shield, Upload, Download, History } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Brain />,
      title: 'Context-Aware Chat',
      description: 'Intelligent conversations that understand and remember context throughout your session.'
    },
    {
      icon: <Shield />,
      title: 'Privacy First',
      description: 'Your data stays secure. Optional memory toggle gives you full control over conversation history.'
    },
    {
      icon: <Upload />,
      title: 'File Context Upload',
      description: 'Upload PDF, TXT, or DOCX files to provide additional context for more informed responses.'
    },
    {
      icon: <History />,
      title: 'Conversation History',
      description: 'Access all your past conversations anytime. Never lose an important discussion.'
    },
    {
      icon: <Download />,
      title: 'Export Chats',
      description: 'Download your conversations in JSON or TXT format for easy backup and sharing.'
    },
    {
      icon: <MessageSquare />,
      title: 'Smart Responses',
      description: 'Powered by advanced AI models with adjustable temperature and token settings.'
    }
  ];

  return (
    <div className="landing-container" data-testid="landing-page">
      <div className="landing-content">
        <section className="hero-section">
          <h1 className="hero-title" data-testid="hero-title">Cognito</h1>
          <p className="hero-tagline" data-testid="hero-tagline">
            Your privacy-first AI conversational partner
          </p>
          
          <div className="features-grid" data-testid="features-grid">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="feature-card"
                data-testid={`feature-card-${index}`}
              >
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>

          <button 
            className="cta-button" 
            onClick={() => navigate('/chat')}
            data-testid="start-chatting-button"
          >
            Start Chatting
          </button>
        </section>

        <footer className="footer" data-testid="landing-footer">
          <div className="footer-links">
            <a href="#about" className="footer-link" data-testid="footer-link-about">About</a>
            <a href="#privacy" className="footer-link" data-testid="footer-link-privacy">Privacy</a>
            <a href="https://github.com" className="footer-link" data-testid="footer-link-github" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="#contact" className="footer-link" data-testid="footer-link-contact">Contact</a>
          </div>
          <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
            © 2025 Cognito. Built for students and developers.
          </p>
        </footer>
      </div>
    </div>
  );
}
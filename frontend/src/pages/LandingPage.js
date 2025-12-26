import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { BookOpen, Brain, Clock, Sparkles, Zap, Target, ChevronRight } from 'lucide-react';

const features = [
  {
    icon: Brain,
    title: 'Bionic Reading',
    description: 'Transform any text into focus-optimized format that guides your eyes naturally through content.'
  },
  {
    icon: Sparkles,
    title: 'AI Summaries',
    description: 'Get intelligent summaries tailored to your learning style and detail preferences.'
  },
  {
    icon: Target,
    title: 'Visual Flowcharts',
    description: 'Convert complex topics into easy-to-understand visual diagrams automatically.'
  },
  {
    icon: Clock,
    title: 'Focus Sessions',
    description: 'Built-in study timer with breaks customized to your attention span.'
  },
  {
    icon: Zap,
    title: 'Progress Tracking',
    description: 'Track your learning streaks and see your improvement over time.'
  },
  {
    icon: BookOpen,
    title: 'Multi-Format Support',
    description: 'Upload PDFs, paste text, or process video links - all in one place.'
  }
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="font-heading text-xl font-bold text-foreground">FocusFlow</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="ghost" data-testid="nav-login-btn">Log in</Button>
              </Link>
              <Link to="/signup">
                <Button className="btn-hero" data-testid="nav-signup-btn">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 gradient-hero sage-mesh relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl"
          >
            <span className="text-sm uppercase tracking-widest text-primary font-medium mb-4 block">
              Study Smarter, Not Harder
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-foreground mb-6">
              Your Personal
              <span className="text-primary"> Learning </span>
              Sanctuary
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground mb-8 max-w-2xl">
              Transform how you study with AI-powered content processing, bionic reading, 
              and personalized learning paths designed around your unique attention patterns.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/signup">
                <Button className="btn-hero group" size="lg" data-testid="hero-cta-btn">
                  Start Learning Free
                  <ChevronRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Button variant="outline" size="lg" className="rounded-full px-6" data-testid="hero-demo-btn">
                Watch Demo
              </Button>
            </div>
          </motion.div>
        </div>
        
        {/* Hero Image */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-[45%] h-[500px] rounded-l-3xl overflow-hidden shadow-hover"
        >
          <img
            src="https://images.unsplash.com/photo-1705417272217-490f4511abeb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwyfHxjYWxtJTIwc3R1ZGVudCUyMHN0dWR5aW5nJTIwbWluaW1hbGlzdCUyMGRlc2t8ZW58MHx8fHwxNzY2NzMyOTQ0fDA&ixlib=rb-4.1.0&q=85"
            alt="Minimalist study desk"
            className="w-full h-full object-cover"
          />
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="text-sm uppercase tracking-widest text-primary font-medium mb-4 block">
              Features
            </span>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Everything You Need to Focus
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Built for learners who want to understand more with less effort.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="elevated-card interactive-card p-8"
                data-testid={`feature-card-${index}`}
              >
                <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-6">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 bg-primary">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-6">
              Ready to Transform Your Study Routine?
            </h2>
            <p className="text-lg text-white/80 mb-8 max-w-2xl mx-auto">
              Join thousands of learners who've improved their focus and retention with FocusFlow.
            </p>
            <Link to="/signup">
              <Button 
                size="lg" 
                className="bg-white text-primary hover:bg-white/90 rounded-full px-8 py-3 font-medium shadow-lg"
                data-testid="cta-signup-btn"
              >
                Get Started for Free
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 bg-foreground">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="font-heading text-xl font-bold text-white">FocusFlow</span>
            </div>
            <p className="text-white/60 text-sm">
              © 2024 FocusFlow. Built for focused learning.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

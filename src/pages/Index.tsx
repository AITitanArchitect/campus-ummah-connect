import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { 
  Users, 
  BookOpen, 
  Heart, 
  Shield, 
  Sparkles, 
  ArrowRight,
  MessageCircle,
  GraduationCap
} from 'lucide-react';
import { useEffect } from 'react';
import heroPattern from '@/assets/hero-pattern.jpg';

export default function Index() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (user && !loading) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  const features = [
    {
      icon: Users,
      title: 'Trusted Circles',
      description: 'Form small, moderated groups with peers and Ostadh who truly understand your journey.',
    },
    {
      icon: BookOpen,
      title: 'Guided Learning',
      description: 'Continue your Islamic education through structured discussions and mentorship.',
    },
    {
      icon: Heart,
      title: 'Emotional Support',
      description: 'Find a safe space to navigate identity, faith, and the challenges of university life.',
    },
    {
      icon: Shield,
      title: 'Trust & Privacy',
      description: 'Built on trust-first principles with verified mentors and moderated communities.',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b">
        <div className="container max-w-6xl flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span className="font-display text-lg font-semibold">Muslim Community</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/auth')}>
              Sign In
            </Button>
            <Button onClick={() => navigate('/auth')}>
              Join Now
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-10"
          style={{ backgroundImage: `url(${heroPattern})` }}
        />
        <div className="absolute inset-0 soft-gradient" />
        <div className="container max-w-6xl px-4 relative">
          <motion.div 
            className="max-w-3xl mx-auto text-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <GraduationCap className="w-4 h-4" />
              <span className="text-sm font-medium">For Muslim University Students</span>
            </motion.div>
            
            <motion.h1 
              className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              Stay Connected to Your{' '}
              <span className="text-primary">Faith & Community</span>
            </motion.h1>
            
            <motion.p 
              className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              A trust-based digital support network that connects Muslim students with Ostadh, 
              peers, and resources for spiritual growth, mentorship, and belonging.
            </motion.p>

            <motion.div 
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <Button size="lg" className="gap-2 text-lg px-8" onClick={() => navigate('/auth')}>
                Join the Community
                <ArrowRight className="w-5 h-5" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2 text-lg px-8">
                <MessageCircle className="w-5 h-5" />
                Learn More
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="py-20 bg-muted/50">
        <div className="container max-w-6xl px-4">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              The Challenge We Address
            </h2>
            <p className="text-lg text-muted-foreground">
              University life brings intense transitions. Many Muslim students leave behind familiar support 
              systems—mosques, madrasas, and trusted teachers—experiencing spiritual disconnection and isolation.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-destructive">?</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">Identity Confusion</h3>
                <p className="text-muted-foreground text-sm">
                  Struggling to maintain Islamic identity in unfamiliar environments
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-accent">∅</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">Lost Connections</h3>
                <p className="text-muted-foreground text-sm">
                  Losing touch with Ostadh and mentors after high school graduation
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-primary">!</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">Silent Struggles</h3>
                <p className="text-muted-foreground text-sm">
                  Facing emotional and spiritual challenges without proper support
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container max-w-6xl px-4">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              A Community Built on Trust
            </h2>
            <p className="text-lg text-muted-foreground">
              More than a social platform—a structured environment designed for meaningful 
              connection, moderation, and growth.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="border-0 shadow-soft group hover:shadow-medium transition-shadow h-full">
                  <CardContent className="p-8 flex gap-6">
                    <div className="p-4 rounded-2xl bg-primary/10 h-fit group-hover:bg-primary/20 transition-colors">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-xl mb-2">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote Section */}
      <section className="py-20 hero-gradient pattern-overlay relative">
        <div className="absolute inset-0 bg-primary/90" />
        <div className="container max-w-4xl px-4 relative z-10">
          <div className="text-center text-primary-foreground">
            <p className="text-2xl md:text-3xl font-display italic mb-6 leading-relaxed">
              "The believers are like one body; if one part suffers, 
              the whole body responds with sleeplessness and fever."
            </p>
            <p className="text-lg opacity-80">— Prophet Muhammad ﷺ</p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container max-w-4xl px-4">
          <Card className="border-0 shadow-medium overflow-hidden">
            <CardContent className="p-0">
              <div className="grid md:grid-cols-2">
                <div className="p-8 md:p-12">
                  <h2 className="text-2xl md:text-3xl font-display font-bold mb-4">
                    Ready to Join?
                  </h2>
                  <p className="text-muted-foreground mb-6">
                    Connect with trusted peers, find mentorship, and grow in your faith 
                    while navigating university life.
                  </p>
                  <Button size="lg" className="gap-2" onClick={() => navigate('/auth')}>
                    Create Your Account
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
                <div className="hero-gradient pattern-overlay relative hidden md:block">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="w-24 h-24 text-primary-foreground/30" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="container max-w-6xl px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="font-display font-semibold">Muslim Community</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Built with trust, for the Ummah. © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

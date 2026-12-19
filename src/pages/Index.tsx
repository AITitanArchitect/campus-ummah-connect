import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/hooks/useLanguage';
import { motion } from 'framer-motion';
import {
  Users,
  BookOpen,
  Heart,
  Shield,
  ArrowRight,
  MessageCircle,
  GraduationCap,
  Languages,
} from 'lucide-react';
import heroPattern from '@/assets/hero-pattern.jpg';
import logoImg from '@/assets/logo.png';

export default function Index() {
  const navigate = useNavigate();
  const { t, toggleLang } = useLanguage();

  const features = [
    {
      icon: Users,
      title: t('feat1Title'),
      description: t('feat1Desc'),
    },
    {
      icon: BookOpen,
      title: t('feat2Title'),
      description: t('feat2Desc'),
    },
    {
      icon: Heart,
      title: t('feat3Title'),
      description: t('feat3Desc'),
    },
    {
      icon: Shield,
      title: t('feat4Title'),
      description: t('feat4Desc'),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b">
        <div className="container max-w-6xl flex items-center justify-between h-14 sm:h-16 px-3 sm:px-4 gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <img src={logoImg} alt={t('brandFull')} className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain" />
            <span className="font-display text-base sm:text-lg font-semibold">{t('brandFull')}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLang}
              className="gap-1 px-2 sm:px-2.5 h-8 text-xs font-medium"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{t('switchLangLabel')}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/directory')}>
              {t('navDirectory')}
            </Button>
            <Button size="sm" onClick={() => navigate('/dashboard')}>
              {t('openApp')}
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
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <GraduationCap className="w-4 h-4" />
              <span className="text-sm font-medium">{t('heroPill')}</span>
            </motion.div>

            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              {t('heroTitleStart')}
              <span className="text-primary">{t('heroTitleHighlight')}</span>
            </motion.h1>

            <motion.p
              className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              {t('heroSubtitle')}
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <Button size="lg" className="gap-2 text-lg px-8" onClick={() => navigate('/dashboard')}>
                {t('enterCommunity')}
                <ArrowRight className="w-5 h-5 rtl:rotate-180" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-lg px-8"
                onClick={() => navigate('/directory')}
              >
                <MessageCircle className="w-5 h-5" />
                {t('learnMore')}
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
              {t('challengeTitle')}
            </h2>
            <p className="text-lg text-muted-foreground">{t('challengeDesc')}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-destructive">?</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{t('challenge1Title')}</h3>
                <p className="text-muted-foreground text-sm">{t('challenge1Desc')}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-accent">∅</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{t('challenge2Title')}</h3>
                <p className="text-muted-foreground text-sm">{t('challenge2Desc')}</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-soft text-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-primary">!</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{t('challenge3Title')}</h3>
                <p className="text-muted-foreground text-sm">{t('challenge3Desc')}</p>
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
              {t('featuresTitle')}
            </h2>
            <p className="text-lg text-muted-foreground">{t('featuresDesc')}</p>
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
              {t('hadithQuote')}
            </p>
            <p className="text-lg opacity-80">{t('hadithAuthor')}</p>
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
                    {t('ctaTitle')}
                  </h2>
                  <p className="text-muted-foreground mb-6">{t('ctaDesc')}</p>
                  <Button size="lg" className="gap-2" onClick={() => navigate('/dashboard')}>
                    {t('ctaButton')}
                    <ArrowRight className="w-5 h-5 rtl:rotate-180" />
                  </Button>
                </div>
                <div className="hero-gradient pattern-overlay relative hidden md:block">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <img src={logoImg} alt="" className="w-24 h-24 rounded-2xl object-contain opacity-90 shadow-lg" />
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
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt={t('brandFull')} className="w-6 h-6 rounded-md object-contain" />
              <span className="font-display font-semibold">{t('brandFull')}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('footerTagline')} © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

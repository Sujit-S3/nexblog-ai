import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiChevronDown, HiQuestionMarkCircle } from 'react-icons/hi';

const FAQ_ITEMS = [
  {
    q: 'What can I do with NexBlog AI?',
    a: 'Sign in to request article drafts, rewrites, grammar and SEO suggestions, translation, research and knowledge-assisted writing. The workflow studio supports saving and running multi-step workflows.',
  },
  {
    q: 'Which AI provider is used?',
    a: 'The platform supports configurable providers. Gemini is configured for the hosted service; responses depend on provider availability and quotas. Other providers require separate configuration.',
  },
  {
    q: 'Does the SEO score guarantee Google rankings?',
    a: 'No. SEO feedback offers editorial suggestions. Search engines decide whether and where to index or rank content.',
  },
  {
    q: 'Can I publish generated content automatically?',
    a: 'Use the signed-in workspace to generate and review drafts. Authorized users can create and manage posts. Review generated facts and citations before publishing.',
  },
  {
    q: 'What about privacy and data protection?',
    a: 'AI endpoints require authentication. AI requests can be sent to a configured external provider; review the privacy policy and avoid submitting sensitive information without authorization.',
  },
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState(0);

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? -1 : idx);
  };

  return (
    <section className="py-28 bg-surface dark:bg-surface-dark relative overflow-hidden border-t border-slate-200/60 dark:border-slate-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16">
          <span className="badge-primary mb-4 inline-flex items-center gap-1.5">
            <HiQuestionMarkCircle className="w-4 h-4 text-primary-500" />
            <span>Got Questions?</span>
          </span>
          <h2 className="font-heading text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight mb-4">
            Frequently Asked <span className="gradient-brand-text">Questions</span>
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-400 font-medium">
            Everything you need to know about the NexBlog AI architecture and publishing suite.
          </p>
        </div>

        <div className="space-y-4">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl glass dark:glass-dark border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden transition-colors"
              >
                <button
                  onClick={() => toggle(idx)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors"
                  aria-expanded={isOpen}
                >
                  <span className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full gradient-brand flex-shrink-0" />
                    {item.q}
                  </span>
                  <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isOpen ? 'gradient-brand text-white shadow-glow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <HiChevronDown className="w-5 h-5" />
                  </motion.div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: 'easeInOut' }}
                    >
                      <div className="px-6 pb-6 pt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/60 dark:border-slate-800">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

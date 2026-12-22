import { Link } from 'react-router-dom';
import { APP_CONTACT_EMAIL, LEGAL_EFFECTIVE_DATE } from '../lib/appConfig';

// Public legal pages. These routes must stay reachable without signing in:
// Meta requires public Privacy Policy / Terms / Data Deletion URLs before a
// Facebook or Instagram Login app can go Live for all users.

function LegalLayout({ title, intro, sections }) {
  return (
    <main className='pt-16 bg-white dark:bg-slate-950'>
      <section className='max-w-3xl mx-auto px-4 sm:px-6 py-16'>
        <h1 className='font-heading text-4xl font-bold text-slate-900 dark:text-white mb-3'>{title}</h1>
        <p className='text-sm text-slate-500 dark:text-slate-400 mb-8'>
          Effective date: {LEGAL_EFFECTIVE_DATE}
        </p>
        <p className='text-slate-600 dark:text-slate-300 leading-relaxed mb-10'>{intro}</p>
        {sections.map((section) => (
          <section key={section.heading} className='mb-8'>
            <h2 className='font-heading text-xl font-semibold text-slate-900 dark:text-white mb-3'>
              {section.heading}
            </h2>
            {(section.paragraphs || []).map((paragraph) => (
              <p key={paragraph} className='text-slate-600 dark:text-slate-300 leading-relaxed mb-3'>
                {paragraph}
              </p>
            ))}
            {section.list && (
              <ul className='list-disc pl-6 space-y-2 text-slate-600 dark:text-slate-300 leading-relaxed'>
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <section className='mb-8'>
          <h2 className='font-heading text-xl font-semibold text-slate-900 dark:text-white mb-3'>Contact</h2>
          <p className='text-slate-600 dark:text-slate-300 leading-relaxed'>
            Questions about this page: email{' '}
            <a href={`mailto:${APP_CONTACT_EMAIL}`} className='text-primary-600 dark:text-primary-400 hover:underline'>
              {APP_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
        <nav className='pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-sm'>
          <Link to='/privacy' className='text-primary-600 dark:text-primary-400 hover:underline'>Privacy Policy</Link>
          <Link to='/terms' className='text-primary-600 dark:text-primary-400 hover:underline'>Terms of Service</Link>
          <Link to='/data-deletion' className='text-primary-600 dark:text-primary-400 hover:underline'>Data Deletion Instructions</Link>
        </nav>
      </section>
    </main>
  );
}

export function PrivacyPolicy() {
  return (
    <LegalLayout
      title='Privacy Policy'
      intro='NexBlog AI is a blogging and AI writing platform that anyone can register for. This policy explains, in plain language, what data we collect when you create an account or use the service, why we collect it, who processes it for us, and the choices you have. We do not sell personal data.'
      sections={[
        {
          heading: 'Data we collect',
          list: [
            'Account data: username and email address when you register with email and password. Your password is stored only as a one-way hash, never in plain text.',
            'Social sign-in data: when you sign in with Google, Facebook, or Instagram, the provider shares your name, profile photo, and a provider account ID with us, plus your email address if the provider supplies one and you allow it. Instagram sign-in does not provide an email address. We do not receive your Google, Facebook, or Instagram password.',
            'Content you create: posts, comments, likes, AI workflows, and documents you upload to the knowledge base, together with text you submit to AI writing tools.',
            'Technical data: an authentication cookie (an httpOnly JWT session cookie) that keeps you signed in, plus standard server logs such as IP address, browser type, and request times, used for security and debugging.',
          ],
        },
        {
          heading: 'How we use data',
          list: [
            'To create and secure your account and keep you signed in.',
            'To operate the blog: publish posts, show comments, and attribute content to your username and profile photo.',
            'To provide AI features you ask for, such as drafting, rewriting, summarising, and answering questions from your uploaded knowledge documents.',
            'To prevent abuse, investigate security incidents, and fix errors.',
          ],
        },
        {
          heading: 'AI processing',
          paragraphs: [
            'When you use an AI feature, the text you submit (and, for knowledge-base answers, relevant excerpts of documents you uploaded) is sent to the AI provider configured for this deployment — Google Gemini, OpenAI, or Anthropic — so it can generate a response. If no AI provider is configured, a built-in local fallback generator is used instead and your text is not sent to an AI provider. Do not submit secrets or other people\u2019s private information to AI tools.',
          ],
        },
        {
          heading: 'Service providers who process data for us',
          list: [
            'MongoDB Atlas — database storage for accounts and content.',
            'Vercel — hosting for the website and API.',
            'Google Firebase — Google sign-in.',
            'Meta — Facebook and Instagram sign-in.',
            'Google Gemini, OpenAI, or Anthropic — AI generation, only when you use AI features and a provider is configured.',
            'Upstash Redis — background job queue, if enabled for this deployment.',
          ],
          paragraphs: [
            'These providers process data only to provide their service to us, under their own privacy terms. We do not sell personal data, and we do not share it for third-party advertising.',
          ],
        },
        {
          heading: 'Cookies',
          paragraphs: [
            'We use a small number of functional cookies: the authentication session cookie, and short-lived cookies that protect the Facebook/Instagram sign-in flow against forgery. We do not use advertising cookies.',
          ],
        },
        {
          heading: 'Retention and deletion',
          paragraphs: [
            'We keep your account and content while your account exists. You can delete your account and associated data at any time — see the Data Deletion Instructions page linked below. Copies may remain briefly in backups and server logs until they are overwritten or expire in normal operations.',
          ],
        },
        {
          heading: 'Your rights',
          paragraphs: [
            'You may ask us to access, correct, export, or delete the personal data we hold about you, and you may object to or restrict certain processing, by contacting us at the email below. We may need to verify that the request comes from the account owner before acting on it.',
          ],
        },
        {
          heading: 'Children',
          paragraphs: [
            'NexBlog AI is not directed at children below the minimum age required to use online services in their country. If you believe a child has created an account, contact us and we will remove it.',
          ],
        },
        {
          heading: 'Security',
          paragraphs: [
            'Passwords are hashed, sessions use httpOnly cookies, and social sign-in tokens are verified on our server. No online service can guarantee perfect security, so use a unique password and keep your provider accounts secure.',
          ],
        },
        {
          heading: 'Changes to this policy',
          paragraphs: [
            'If we change this policy, we will update this page and its effective date. Material changes will be highlighted in the app where practical.',
          ],
        },
      ]}
    />
  );
}

export function TermsOfService() {
  return (
    <LegalLayout
      title='Terms of Service'
      intro='These terms govern your use of NexBlog AI. By creating an account — with email and password, Google, Facebook, or Instagram — or by otherwise using the service, you agree to these terms and to the Privacy Policy.'
      sections={[
        {
          heading: 'Accounts',
          paragraphs: [
            'Registration is open to anyone who meets the minimum age required to use online services in their country. You are responsible for activity under your account and for keeping your sign-in method secure. Provide accurate account information, and tell us if you believe your account has been compromised. Some features (for example publishing posts) may be limited by account role or availability.',
          ],
        },
        {
          heading: 'Your content',
          paragraphs: [
            'You keep ownership of the content you create. By posting content on NexBlog AI you give us a non-exclusive, worldwide, royalty-free licence to store, display, and distribute it as needed to operate the service. You are responsible for having the rights to everything you post or upload, including documents added to the knowledge base.',
          ],
        },
        {
          heading: 'Acceptable use',
          list: [
            'Do not post content that is illegal, infringes someone else\u2019s rights, or harasses or impersonates others.',
            'Do not attempt to access another user\u2019s account or data, probe or overload the service, or bypass security or rate limits.',
            'Do not use AI features to generate spam, deceptive content, or material that violates these terms.',
            'Do not upload malware or content you do not have the right to use.',
          ],
        },
        {
          heading: 'AI features',
          paragraphs: [
            'AI output is generated automatically and may be inaccurate, incomplete, or similar to output given to other users. Review AI-generated content before publishing or relying on it; you are responsible for what you publish. AI features may be changed, limited, or unavailable at times.',
          ],
        },
        {
          heading: 'Suspension and termination',
          paragraphs: [
            'You may stop using the service and delete your account at any time (see the Data Deletion Instructions page). We may suspend or remove accounts or content that violate these terms or that create legal or security risk.',
          ],
        },
        {
          heading: 'Service provided as-is',
          paragraphs: [
            'NexBlog AI is provided \u201cas is\u201d and \u201cas available\u201d, without warranties of any kind. To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of the service, or for content posted by users.',
          ],
        },
        {
          heading: 'Changes to these terms',
          paragraphs: [
            'We may update these terms; the current version will always be on this page with its effective date. Continuing to use the service after a change means you accept the updated terms.',
          ],
        },
      ]}
    />
  );
}

export function DataDeletion() {
  return (
    <LegalLayout
      title='Data Deletion Instructions'
      intro='You can delete your NexBlog AI account and the personal data associated with it at any time, whichever way you signed up — email and password, Google, Facebook, or Instagram. Deleting your NexBlog AI account does not delete your Google, Facebook, or Instagram account.'
      sections={[
        {
          heading: 'Option 1: delete in the app (fastest)',
          list: [
            'Sign in to NexBlog AI.',
            'Open Dashboard, then the Profile tab.',
            'Choose \u201cDelete Account\u201d and confirm.',
            'Your account and associated data are deleted immediately and you are signed out.',
          ],
        },
        {
          heading: 'Option 2: request deletion by email',
          paragraphs: [
            `If you cannot sign in, email ${APP_CONTACT_EMAIL} from the email address on your account (or tell us your username and which sign-in method you used — Google, Facebook, or Instagram). We will verify that the request comes from the account owner, then delete the account and confirm by reply. We aim to complete verified email requests within 30 days.`,
          ],
        },
        {
          heading: 'What is deleted',
          list: [
            'Your account record: username, email address, password hash, profile photo, and Google/Facebook/Instagram provider IDs linked to the account.',
            'Posts and comments you created, and your likes on other people\u2019s comments.',
            'Documents and text chunks you uploaded to the knowledge base.',
            'Your AI workflows, AI memory, and AI usage logs.',
          ],
          paragraphs: [
            'Copies may remain briefly in backups and server logs until they are overwritten or expire in normal operations. Content other users have quoted or copied outside NexBlog AI is outside our control.',
          ],
        },
        {
          heading: 'Removing NexBlog AI from your provider account',
          paragraphs: [
            'You can also revoke NexBlog AI\u2019s access in your Google, Facebook, or Instagram account settings (apps/connected-apps section). Revoking access stops future sign-ins with that provider but does not by itself delete data already stored in NexBlog AI — use one of the options above for that.',
          ],
        },
      ]}
    />
  );
}

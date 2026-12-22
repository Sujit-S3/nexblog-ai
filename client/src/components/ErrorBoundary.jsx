import { Component } from 'react';

// Last-resort guard: a render crash must show a recoverable message,
// never a blank white page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('NexBlog render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', fontFamily: 'system-ui, sans-serif', padding: '24px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Something went wrong loading NexBlog</h1>
          <p style={{ color: '#64748b', maxWidth: '420px' }}>
            Please reload the page. If it keeps happening, try again in a few minutes.
          </p>
          <button
            type='button'
            onClick={() => window.location.reload()}
            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: '#4f46e5', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

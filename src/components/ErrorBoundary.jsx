import { Component } from 'react';
import { ErrorState } from './ui';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error:', error, info?.componentStack); }
  componentDidUpdate(prev) { if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null }); }
  render() {
    if (this.state.error) return <div className="p-6"><ErrorState title="This page hit a problem" message="The rest of the app is fine. Try again, or go to another page." onRetry={() => this.setState({ error: null })} /></div>;
    return this.props.children;
  }
}

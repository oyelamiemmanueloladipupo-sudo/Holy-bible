import {Component, type ErrorInfo, type ReactNode} from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {hasError: false};

  static getDerivedStateFromError(): State {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({hasError: false});
    try {
      window.location.reload();
    } catch {
      // ignore
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#202F4C] px-6 text-center text-white">
          <img
            src="/pwa-192x192.png"
            alt="Holy Bible KJV"
            className="h-20 w-20 rounded-2xl shadow-lg"
          />
          <h1 className="mt-5 font-scripture-serif text-2xl font-semibold">
            Holy Bible KJV
          </h1>
          <p className="mt-2 max-w-xs text-sm text-white/80">
            Something went wrong while loading this screen. Tap below to reload safely.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 min-h-[44px] rounded-xl bg-[#D4AF6A] px-6 text-sm font-semibold text-[#1C1917]"
          >
            Reload App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

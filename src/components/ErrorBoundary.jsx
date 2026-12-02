import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Button from "./ui/Button";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an uncaught error:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[50vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-theme rounded-2xl p-6 text-center shadow-md">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
              <AlertTriangle size={24} />
            </div>

            <h2 className="text-lg font-bold text-theme mb-2">Something went wrong</h2>
            <p className="text-xs text-secondary leading-relaxed mb-6">
              An unexpected error occurred while displaying this section. Please reload the module to continue.
            </p>

            {import.meta.env.DEV && this.state.error?.message && (
              <div className="mb-6 p-3 bg-red-500/5 border border-red-500/20 rounded-lg text-left overflow-auto max-h-32 text-[11px] font-mono text-red-600 dark:text-red-400">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center justify-center gap-3">
              <Button variant="secondary" onClick={() => (window.location.href = "/")}>
                <Home size={14} className="mr-1.5" />
                Dashboard
              </Button>
              <Button onClick={this.handleReload}>
                <RefreshCw size={14} className="mr-1.5" />
                Reload Page
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

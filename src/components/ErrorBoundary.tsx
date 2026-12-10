import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: import.meta.env.DEV
        ? error.message
        : "Unexpect error occurred while displaying the workspace.",
    };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo) {
    // In production, send error and component stack to error-monitoring service
    console.error("Uncaught UI Error: ", error, info.componentStack);
  }

  private handleReset = () => {
    window.location.reload();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
          <div
            role="alert"
            className="w-full max-w-md rounded-xl border border-rose-500/30 bg-slate-900 p-6 shadow-xl"
          >
            <h1 className="text-lg font-semibold text-rose-300">Something went wrong</h1>

            <p className="mt-2 text-sm text-slate-300">{this.state.errorMessage}</p>

            <button
              type="button"
              onClick={this.handleReset}
              className="mt-5 inline-flex items-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Reload workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log strictly for developer debugging without displaying internal stack traces to users
    console.error('BriefReady UI error boundary caught:', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F2EDE3] px-4 py-10">
          <Card padding="lg" className="w-full max-w-lg space-y-4 text-center">
            <h1 className="font-editorial text-[26px] font-medium text-[#292329]">
              Something interrupted this view
            </h1>
            <p className="text-[14.5px] leading-[1.6] text-[#66605D]">
              Your saved local sessions and edits remain in browser storage. Reload the
              workspace to continue safely.
            </p>
            <div className="pt-2">
              <Button onClick={this.handleReload}>Return to Overview</Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}

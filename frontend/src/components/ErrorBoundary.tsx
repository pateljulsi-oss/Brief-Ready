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

  private handleReloadHome = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  private handleReloadWorkspace = () => {
    this.setState({ hasError: false });
    window.location.assign('/overview');
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-light-surface px-gutter-md py-10">
          <Card padding="lg" className="w-full max-w-lg space-y-gutter-md text-center">
            <h1 className="font-headline text-headline-md font-semibold text-light-on-surface">
              Something interrupted this view
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Your saved local sessions and edits remain in browser storage. Reload the
              workspace to continue safely.
            </p>
            <div className="flex flex-wrap justify-center gap-gutter-sm pt-2">
              <Button variant="secondary" onClick={this.handleReloadHome}>
                Return Home
              </Button>
              <Button onClick={this.handleReloadWorkspace}>
                Open Workspace Overview
              </Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
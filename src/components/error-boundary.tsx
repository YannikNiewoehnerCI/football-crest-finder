"use client";

import React from "react";

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  State
> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="text-red-400 text-sm p-4 border border-red-800/50 rounded-xl">
            Something went wrong: {this.state.error.message}
          </div>
        )
      );
    }
    return this.props.children;
  }
}

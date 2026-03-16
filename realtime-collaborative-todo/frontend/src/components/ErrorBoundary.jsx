import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, retryCount: 0 };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info);
  }

  handleRetry = () => {
    this.setState((s) => ({ hasError: false, error: null, retryCount: s.retryCount + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
          <h2>Something went wrong</h2>
          <p>The board encountered an unexpected error.</p>
          {import.meta.env.DEV && (
            <details style={{ textAlign:"left", background:"#fde8e8", padding:12, borderRadius:8, marginBottom:20, fontSize:12 }}>
              <summary style={{ cursor:"pointer", color:"#c62828" }}>Error details</summary>
              <pre style={{ marginTop:8, overflow:"auto", color:"#b71c1c" }}>{this.state.error?.toString()}</pre>
            </details>
          )}
          <div className="btn-row">
            <button className="btn btn-primary" style={{width:"auto"}} onClick={this.handleRetry}>
              🔄 Try Again {this.state.retryCount > 0 && `(${this.state.retryCount})`}
            </button>
            <button className="btn btn-secondary" onClick={() => window.location.reload()}>
              ↺ Reload Page
            </button>
          </div>
        </div>
      );
    }
    return <React.Fragment key={this.state.retryCount}>{this.props.children}</React.Fragment>;
  }
}

export default ErrorBoundary;

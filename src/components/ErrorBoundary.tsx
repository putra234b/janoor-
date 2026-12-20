import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan tak terduga.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFCF7] text-[#2B211D] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E6DAC9] bg-[#F5EBDD]/40 p-8 text-center">
            <h1 className="font-editorial text-3xl italic mb-3">Maaf, ada kendala sementara</h1>
            <p className="text-sm text-[#6E5A4D] mb-6 leading-relaxed">
              Aplikasi mengalami gangguan saat memproses permintaan. Silakan muat ulang halaman atau coba kembali beberapa saat lagi.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#2B211D] text-[#FFFCF7] text-sm tracking-wide hover:bg-[#634431] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

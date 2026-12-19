import {Component, type ErrorInfo, type ReactNode} from 'react';
import {AlertCircle, RotateCcw} from 'lucide-react';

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
      message: error.message || 'Terjadi kesalahan yang tidak terduga.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({hasError: false, message: ''});
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F5] flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-white border border-[#E5E8E4] rounded-2xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FDF2F1] text-[#B03A2E] flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-[#14201C] mb-2">
              Halaman mengalami kendala
            </h1>
            <p className="text-sm text-[#55635D] mb-6 leading-relaxed">
              Kami mengalami gangguan sementara saat memuat data Anda. Silakan
              muat ulang tampilan ini.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F6B5B] text-white text-sm font-semibold hover:bg-[#0B5347] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Coba Lagi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

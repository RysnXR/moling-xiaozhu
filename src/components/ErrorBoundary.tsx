import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * 全域宣紙風格錯誤邊界：避免任何未預期的執行期例外導致畫面全白無法操作
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '頁面渲染時發生未預期錯誤',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[墨靈小築 ErrorBoundary]', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('moling_pet_state_v1');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: '#F5EFE0', color: '#1F1E1C' }}
      >
        <div
          className="w-full max-w-md rounded-sm p-6 text-center space-y-4"
          style={{
            backgroundColor: '#EDE3CC',
            border: '1px solid #C9A45C',
            boxShadow: 'inset 0 0 18px rgba(201, 164, 92, 0.14)',
          }}
        >
          <span
            className="inline-block px-2 py-0.5 text-xs rounded-[1px]"
            style={{ border: '1.5px solid #9D2933', color: '#9D2933' }}
          >
            墨
          </span>
          <h1 className="text-lg font-display font-semibold tracking-wider">
            書齋暫歇，筆墨待整
          </h1>
          <p className="text-xs leading-relaxed" style={{ color: '#424C50' }}>
            畫面載入時遇到意外狀況（{this.state.message}）。可嘗試重新整理；若舊存檔格式不相容，亦可清除目前養成進度重新落墨。
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 min-h-[44px] rounded-[2px] text-sm cursor-pointer"
              style={{
                backgroundColor: '#789262',
                color: '#F5EFE0',
              }}
            >
              重新整理
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="px-4 min-h-[44px] rounded-[2px] text-sm cursor-pointer"
              style={{
                border: '1px solid #9D2933',
                color: '#9D2933',
                backgroundColor: 'rgba(157, 41, 51, 0.06)',
              }}
            >
              重置存檔
            </button>
          </div>
        </div>
      </div>
    );
  }
}

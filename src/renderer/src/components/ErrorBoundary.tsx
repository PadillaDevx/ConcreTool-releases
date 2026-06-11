import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, Result } from 'antd'
import i18n from '../i18n'

interface Props {
    children: ReactNode
}

interface State {
    hasError: boolean
    error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error }
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error('ErrorBoundary caught:', error, info.componentStack)
    }

    handleReload = (): void => {
        this.setState({ hasError: false, error: null })
        window.location.reload()
    }

    render(): ReactNode {
        if (this.state.hasError) {
            return (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
                    <Result
                        status="error"
                        title={i18n.t('errorBoundary.title')}
                        subTitle={this.state.error?.message ?? i18n.t('errorBoundary.description')}
                        extra={
                            <Button type="primary" onClick={this.handleReload}>
                                {i18n.t('errorBoundary.reload')}
                            </Button>
                        }
                    />
                </div>
            )
        }
        return this.props.children
    }
}

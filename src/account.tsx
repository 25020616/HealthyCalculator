import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BadgeCheck, CloudOff, Eye, EyeOff, LoaderCircle, LockKeyhole, LogOut, Mail, MailCheck } from 'lucide-react'
import type { User } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore/lite'
import { loadAccountDatabase, loadAccountServices, type AccountServices } from './firebase'
import { useI18n } from './i18n'
import { Button, Dialog } from './ui'
import './account.css'

type AccountState =
  | { status: 'loading' | 'unconfigured' | 'signed-out'; uid?: never; email?: never; db?: never; error?: never }
  | { status: 'unverified'; uid?: never; email?: string; db?: never; error?: never }
  | { status: 'signed-in'; uid: string; email?: string; db: Firestore; error?: never }
  | { status: 'error'; uid?: never; email?: string; db?: never; error: string }

export type AccountController = AccountState & {
  busy: boolean
  signUp: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resendVerification: () => Promise<void>
  refreshVerification: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
  retry: () => void
}

function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : 'account/unavailable'
}

function accountError(code: string) {
  return Object.assign(new Error(code), { code })
}

export function useAccount(): AccountController {
  const { locale } = useI18n()
  const [state, setState] = useState<AccountState>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const pending = useRef(false)
  const services = useRef<AccountServices | undefined>(undefined)
  const updateSession = useRef<((user: User | null) => Promise<void>) | undefined>(undefined)

  useEffect(() => {
    let active = true
    let revision = 0
    let unsubscribe: (() => void) | undefined
    void loadAccountServices().then(loaded => {
      if (!active) return
      if (!loaded) {
        setState({ status: 'unconfigured' })
        return
      }
      services.current = loaded
      const acceptUser = async (user: User | null) => {
        const request = ++revision
        if (!user) {
          setState({ status: 'signed-out' })
          return
        }
        const email = user.email ?? undefined
        if (!user.emailVerified) {
          setState({ status: 'unverified', email })
          return
        }
        setState({ status: 'loading' })
        try {
          const db = await loadAccountDatabase(loaded.app)
          if (active && request === revision) setState({ status: 'signed-in', uid: user.uid, email, db })
        } catch (error) {
          if (active && request === revision) setState({ status: 'error', email, error: errorCode(error) })
        }
      }
      updateSession.current = acceptUser
      unsubscribe = loaded.authApi.onAuthStateChanged(loaded.auth, user => {
        if (active) void acceptUser(user)
      })
    }).catch(error => {
      if (active) setState({ status: 'error', error: errorCode(error) })
    })
    return () => {
      active = false
      unsubscribe?.()
      services.current = undefined
      updateSession.current = undefined
    }
  }, [attempt])

  async function run(task: (loaded: AccountServices) => Promise<void>) {
    const loaded = services.current
    if (!loaded) throw accountError('account/unavailable')
    if (pending.current) throw accountError('account/busy')
    pending.current = true
    setBusy(true)
    try {
      loaded.auth.languageCode = locale
      await task(loaded)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return {
    ...state,
    busy,
    signUp: (email, password) => run(async ({ auth, authApi }) => {
      const { user } = await authApi.createUserWithEmailAndPassword(auth, email.trim(), password)
      try {
        await authApi.sendEmailVerification(user)
      } catch (error) {
        const code = errorCode(error)
        if (code === 'auth/network-request-failed' || code === 'auth/too-many-requests') throw error
        throw accountError('account/email-send-failed')
      }
    }),
    signIn: (email, password) => run(async ({ auth, authApi }) => {
      await authApi.signInWithEmailAndPassword(auth, email.trim(), password)
    }),
    signInWithGoogle: () => run(async ({ auth, authApi }) => {
      const provider = new authApi.GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      try {
        await authApi.signInWithPopup(auth, provider)
      } catch (error) {
        if (errorCode(error) === 'auth/popup-blocked') {
          await authApi.signInWithRedirect(auth, provider)
          return
        }
        throw error
      }
    }),
    resendVerification: () => run(async ({ auth, authApi }) => {
      if (!auth.currentUser || auth.currentUser.emailVerified) throw accountError('account/unavailable')
      await authApi.sendEmailVerification(auth.currentUser)
    }),
    refreshVerification: () => run(async ({ auth, authApi }) => {
      const user = auth.currentUser
      if (!user) throw accountError('account/unavailable')
      await authApi.reload(user)
      if (!user.emailVerified) throw accountError('account/email-not-verified')
      await authApi.getIdToken(user, true)
      if (auth.currentUser === user) await updateSession.current?.(user)
    }),
    resetPassword: email => run(async ({ auth, authApi }) => {
      try {
        await authApi.sendPasswordResetEmail(auth, email.trim())
      } catch (error) {
        if (errorCode(error) !== 'auth/user-not-found') throw error
      }
    }),
    signOut: () => run(async ({ auth, authApi }) => {
      await authApi.signOut(auth)
    }),
    retry: () => {
      setState({ status: 'loading' })
      setAttempt(value => value + 1)
    },
  }
}

const en = {
  title: 'Your account',
  connect: 'Sign in to access your account on other devices.',
  signIn: 'Sign in',
  signUp: 'Create account',
  googleSignIn: 'Continue with Google',
  orDivider: 'or with email',
  reset: 'Reset password',
  submitReset: 'Email me a reset link',
  email: 'Email address',
  password: 'Password',
  passwordHint: 'Use at least 6 characters.',
  show: 'Show password',
  hide: 'Hide password',
  forgot: 'Forgot your password?',
  haveAccount: 'Already have an account?',
  newAccount: 'New to HealthyCalculator?',
  back: 'Back to sign in',
  resetDetail: 'Enter your email address to request a password reset link.',
  resetSent: 'If an account uses this email, a password reset link will arrive shortly.',
  loading: 'Connecting to your account…',
  unconfigured: 'Accounts are currently unavailable. You can keep using the app on this device.',
  unavailable: 'Couldn’t connect to accounts. Try again in a moment.',
  retry: 'Try again',
  verify: 'Verify your email',
  verifyDetail: 'Open the verification link sent to your email, then return here.',
  verified: 'Your email has been verified.',
  check: 'I verified my email',
  resend: 'Resend email',
  resendWait: 'Resend in',
  verificationSent: 'Verification email sent. Check your inbox and spam folder.',
  signOut: 'Sign out',
  current: 'Signed in',
  invalidEmail: 'Enter a valid email address.',
  invalidLogin: 'That email or password didn’t match. Try again or reset your password.',
  weakPassword: 'Choose a stronger password to create your account.',
  emailUnavailable: 'Couldn’t create an account with this email. Try signing in or resetting your password.',
  tooManyRequests: 'Too many attempts. Wait a little before trying again.',
  network: 'Check your connection and try again.',
  disabled: 'Sign-in is unavailable for this account.',
  notVerified: 'Your email is still unverified. Open the verification link, then check again.',
  sendFailure: 'Couldn’t send the email. Try again in a moment.',
  popupClosed: 'Google sign-in was closed before finishing.',
  differentCredential: 'This email already uses password sign-in. Sign in with your email and password instead.',
  unauthorizedDomain: 'This domain is not authorized in Firebase Authentication yet.',
  actionFailure: 'Couldn’t complete that action. Try again in a moment.',
}

type AccountCopy = typeof en

const translations: Record<'vi' | 'en' | 'ja' | 'ko', AccountCopy> = {
  en,
  vi: {
    title: 'Tài khoản của bạn',
    connect: 'Đăng nhập để dùng tài khoản trên các thiết bị khác.',
    signIn: 'Đăng nhập',
    signUp: 'Tạo tài khoản',
    googleSignIn: 'Tiếp tục với Google',
    orDivider: 'hoặc dùng email',
    reset: 'Đặt lại mật khẩu',
    submitReset: 'Gửi liên kết qua email',
    email: 'Địa chỉ email',
    password: 'Mật khẩu',
    passwordHint: 'Dùng ít nhất 6 ký tự.',
    show: 'Hiện mật khẩu',
    hide: 'Ẩn mật khẩu',
    forgot: 'Quên mật khẩu?',
    haveAccount: 'Đã có tài khoản?',
    newAccount: 'Lần đầu dùng HealthyCalculator?',
    back: 'Quay lại đăng nhập',
    resetDetail: 'Nhập địa chỉ email để nhận liên kết đặt lại mật khẩu.',
    resetSent: 'Nếu email này có tài khoản, bạn sẽ sớm nhận được liên kết đặt lại mật khẩu.',
    loading: 'Đang kết nối với tài khoản…',
    unconfigured: 'Tính năng tài khoản hiện chưa khả dụng. Bạn vẫn có thể dùng ứng dụng trên thiết bị này.',
    unavailable: 'Chưa thể kết nối với tài khoản. Hãy thử lại sau giây lát.',
    retry: 'Thử lại',
    verify: 'Xác minh email',
    verifyDetail: 'Mở liên kết xác minh đã gửi vào email, rồi quay lại đây.',
    verified: 'Email của bạn đã được xác minh.',
    check: 'Tôi đã xác minh email',
    resend: 'Gửi lại email',
    resendWait: 'Gửi lại sau',
    verificationSent: 'Đã gửi email xác minh. Hãy kiểm tra hộp thư đến và thư rác.',
    signOut: 'Đăng xuất',
    current: 'Đã đăng nhập',
    invalidEmail: 'Hãy nhập địa chỉ email hợp lệ.',
    invalidLogin: 'Email hoặc mật khẩu chưa đúng. Hãy thử lại hoặc đặt lại mật khẩu.',
    weakPassword: 'Hãy chọn mật khẩu mạnh hơn để tạo tài khoản.',
    emailUnavailable: 'Chưa thể tạo tài khoản với email này. Hãy thử đăng nhập hoặc đặt lại mật khẩu.',
    tooManyRequests: 'Bạn đã thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.',
    network: 'Hãy kiểm tra kết nối và thử lại.',
    disabled: 'Tài khoản này chưa thể đăng nhập.',
    notVerified: 'Email của bạn chưa được xác minh. Hãy mở liên kết xác minh rồi kiểm tra lại.',
    sendFailure: 'Chưa thể gửi email. Hãy thử lại sau giây lát.',
    popupClosed: 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.',
    differentCredential: 'Email này đã đăng ký bằng mật khẩu. Hãy đăng nhập bằng Email và mật khẩu.',
    unauthorizedDomain: 'Tên miền này chưa được thêm vào Authorized domains của Firebase Auth.',
    actionFailure: 'Chưa thể hoàn tất thao tác. Hãy thử lại sau giây lát.',
  },
  ja: {
    title: 'アカウント',
    connect: 'ほかの端末でも利用するにはログインしてください。',
    signIn: 'ログイン',
    signUp: 'アカウントを作成',
    googleSignIn: 'Google で続行',
    orDivider: 'またはメールで',
    reset: 'パスワードを再設定',
    submitReset: '再設定リンクを送信',
    email: 'メールアドレス',
    password: 'パスワード',
    passwordHint: '6文字以上で入力してください。',
    show: 'パスワードを表示',
    hide: 'パスワードを隠す',
    forgot: 'パスワードをお忘れですか？',
    haveAccount: 'アカウントをお持ちですか？',
    newAccount: 'HealthyCalculatorは初めてですか？',
    back: 'ログインに戻る',
    resetDetail: '再設定リンクを受け取るメールアドレスを入力してください。',
    resetSent: 'このメールアドレスで登録されている場合は、まもなく再設定リンクが届きます。',
    loading: 'アカウントに接続しています…',
    unconfigured: '現在、アカウント機能は利用できません。この端末では引き続きアプリを使えます。',
    unavailable: 'アカウントに接続できませんでした。少し時間をおいて再試行してください。',
    retry: '再試行',
    verify: 'メールアドレスの確認',
    verifyDetail: 'メールの確認リンクを開いたあと、ここに戻ってください。',
    verified: 'メールアドレスを確認しました。',
    check: 'メールを確認しました',
    resend: 'メールを再送',
    resendWait: '再送できるまで',
    verificationSent: '確認メールを送信しました。受信トレイと迷惑メールフォルダーをご確認ください。',
    signOut: 'ログアウト',
    current: 'ログイン済み',
    invalidEmail: '有効なメールアドレスを入力してください。',
    invalidLogin: 'メールアドレスまたはパスワードが違います。再入力するか、パスワードを再設定してください。',
    weakPassword: 'より強いパスワードを設定してください。',
    emailUnavailable: 'このメールアドレスで登録できませんでした。ログインするか、パスワードを再設定してください。',
    tooManyRequests: '試行回数が多すぎます。少し時間をおいて再試行してください。',
    network: '通信状況を確認して、再試行してください。',
    disabled: 'このアカウントではログインできません。',
    notVerified: 'メールアドレスはまだ確認されていません。確認リンクを開いたあと、もう一度お試しください。',
    sendFailure: 'メールを送信できませんでした。少し時間をおいて再試行してください。',
    popupClosed: '完了前に Google ログイン画面が閉じられました。',
    differentCredential: 'このメールアドレスはすでにパスワードで登録されています。メールとパスワードでログインしてください。',
    unauthorizedDomain: 'このドメインは Firebase Auth の承認済みドメインに登録されていません。',
    actionFailure: '処理を完了できませんでした。少し時間をおいて再試行してください。',
  },
  ko: {
    title: '내 계정',
    connect: '다른 기기에서도 계정을 사용하려면 로그인하세요.',
    signIn: '로그인',
    signUp: '계정 만들기',
    googleSignIn: 'Google로 계속하기',
    orDivider: '또는 이메일로',
    reset: '비밀번호 재설정',
    submitReset: '재설정 링크 보내기',
    email: '이메일 주소',
    password: '비밀번호',
    passwordHint: '6자 이상 입력하세요.',
    show: '비밀번호 표시',
    hide: '비밀번호 숨기기',
    forgot: '비밀번호를 잊으셨나요?',
    haveAccount: '이미 계정이 있나요?',
    newAccount: 'HealthyCalculator가 처음인가요?',
    back: '로그인으로 돌아가기',
    resetDetail: '재설정 링크를 받을 이메일 주소를 입력하세요.',
    resetSent: '이 이메일로 등록된 계정이 있다면 재설정 링크가 곧 도착합니다.',
    loading: '계정에 연결하는 중…',
    unconfigured: '현재 계정 기능을 사용할 수 없습니다. 이 기기에서는 계속 앱을 사용할 수 있습니다.',
    unavailable: '계정에 연결하지 못했습니다. 잠시 후 다시 시도하세요.',
    retry: '다시 시도',
    verify: '이메일 인증',
    verifyDetail: '받은 이메일의 인증 링크를 열고 이 화면으로 돌아오세요.',
    verified: '이메일이 인증되었습니다.',
    check: '이메일을 인증했어요',
    resend: '이메일 다시 보내기',
    resendWait: '다시 보내기까지',
    verificationSent: '인증 이메일을 보냈습니다. 받은편지함과 스팸함을 확인하세요.',
    signOut: '로그아웃',
    current: '로그인됨',
    invalidEmail: '올바른 이메일 주소를 입력하세요.',
    invalidLogin: '이메일 또는 비밀번호가 일치하지 않습니다. 다시 입력하거나 비밀번호를 재설정하세요.',
    weakPassword: '더 강력한 비밀번호를 설정하세요.',
    emailUnavailable: '이 이메일로 계정을 만들 수 없습니다. 로그인하거나 비밀번호를 재설정하세요.',
    tooManyRequests: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도하세요.',
    network: '연결 상태를 확인하고 다시 시도하세요.',
    disabled: '이 계정으로는 로그인할 수 없습니다.',
    notVerified: '이메일이 아직 인증되지 않았습니다. 인증 링크를 열고 다시 확인하세요.',
    sendFailure: '이메일을 보내지 못했습니다. 잠시 후 다시 시도하세요.',
    popupClosed: '완료되기 전에 Google 로그인 창이 닫혔습니다.',
    differentCredential: '이 이메일은 이미 비밀번호로 가입되어 있습니다. 이메일과 비밀번호로 로그인하세요.',
    unauthorizedDomain: '이 도메인은 아직 Firebase Auth 승인 도메인에 추가되지 않았습니다.',
    actionFailure: '작업을 완료하지 못했습니다. 잠시 후 다시 시도하세요.',
  },
}

type Mode = 'sign-in' | 'sign-up' | 'reset'
type Feedback = { kind: 'success' | 'error'; key: keyof AccountCopy }
const errors: Record<string, keyof AccountCopy> = {
  'account/email-send-failed': 'sendFailure',
  'account/email-not-verified': 'notVerified',
  'auth/account-exists-with-different-credential': 'differentCredential',
  'auth/cancelled-popup-request': 'popupClosed',
  'auth/email-already-in-use': 'emailUnavailable',
  'auth/invalid-credential': 'invalidLogin',
  'auth/invalid-email': 'invalidEmail',
  'auth/network-request-failed': 'network',
  'auth/password-does-not-meet-requirements': 'weakPassword',
  'auth/popup-closed-by-user': 'popupClosed',
  'auth/too-many-requests': 'tooManyRequests',
  'auth/unauthorized-domain': 'unauthorizedDomain',
  'auth/user-disabled': 'disabled',
  'auth/user-not-found': 'invalidLogin',
  'auth/weak-password': 'weakPassword',
  'auth/wrong-password': 'invalidLogin',
}

export function AccountDialog({ account, open, onClose }: { account: AccountController; open: boolean; onClose: () => void }) {
  return open ? <AccountPanel account={account} onClose={onClose} /> : null
}

function AccountPanel({ account, onClose }: { account: AccountController; onClose: () => void }) {
  const { locale } = useI18n()
  const copy = translations[locale]
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>()
  const [resendSeconds, setResendSeconds] = useState(0)
  const emailInput = useRef<HTMLInputElement>(null)
  const resendAt = useRef(0)

  useEffect(() => {
    if (resendSeconds === 0) return
    const timer = window.setTimeout(() => {
      setResendSeconds(Math.max(0, Math.ceil((resendAt.current - Date.now()) / 1000)))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])

  function changeMode(next: Mode) {
    setMode(next)
    setFeedback(undefined)
    setPassword('')
    setShowPassword(false)
    emailInput.current?.focus()
  }

  async function perform(action: () => Promise<void>, success?: keyof AccountCopy, fallback: keyof AccountCopy = 'actionFailure') {
    setFeedback(undefined)
    try {
      await action()
      if (success === 'verificationSent') {
        resendAt.current = Date.now() + 30_000
        setResendSeconds(30)
      }
      if (success) setFeedback({ kind: 'success', key: success })
    } catch (error) {
      const code = errorCode(error)
      if (code !== 'account/busy') setFeedback({ kind: 'error', key: errors[code] ?? fallback })
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mode === 'reset') {
      void perform(() => account.resetPassword(email), 'resetSent', 'sendFailure')
    } else if (mode === 'sign-up') {
      void perform(async () => {
        const request = account.signUp(email, password)
        setPassword('')
        await request
      }, 'verificationSent')
    } else {
      void perform(async () => {
        await account.signIn(email, password)
        setPassword('')
      })
    }
  }

  function handleSignOut() {
    void perform(async () => {
      await account.signOut()
      setEmail('')
      resendAt.current = 0
      setResendSeconds(0)
      changeMode('sign-in')
    })
  }

  const title = account.status === 'signed-out'
    ? copy[mode === 'sign-up' ? 'signUp' : mode === 'reset' ? 'reset' : 'signIn']
    : account.status === 'unverified' ? copy.verify : copy.title

  const signOut = <Button className="account-signout" disabled={account.busy} onClick={handleSignOut}>
    <LogOut size={16} aria-hidden="true" /> {copy.signOut}
  </Button>

  return <Dialog title={title} onClose={onClose}>
    <div className="account-panel">
      <div className="account-content" aria-busy={account.busy || account.status === 'loading'}>
        {account.status === 'loading' && <div className="account-status" role="status">
          <LoaderCircle className="account-spinner" size={20} aria-hidden="true" /> <span>{copy.loading}</span>
        </div>}
        {account.status === 'unconfigured' && <div className="account-status">
          <CloudOff size={20} aria-hidden="true" /> <p>{copy.unconfigured}</p>
        </div>}
        {account.status === 'error' && <>
          <div className="account-status" role="alert">
            <CloudOff size={20} aria-hidden="true" /> <p>{copy.unavailable}</p>
          </div>
          <div className="account-actions">
            <Button onClick={account.retry} disabled={account.busy}>{copy.retry}</Button>
            {account.email && signOut}
          </div>
        </>}
        {account.status === 'signed-in' && <>
          <div className="account-identity">
            <span className="account-icon"><BadgeCheck size={21} aria-hidden="true" /></span>
            <div><strong>{account.email || copy.current}</strong><p>{copy.verified}</p></div>
          </div>
          <div className="account-actions">{signOut}</div>
        </>}
        {account.status === 'unverified' && <>
          <div className="account-identity">
            <span className="account-icon"><MailCheck size={21} aria-hidden="true" /></span>
            <div>{account.email && <strong>{account.email}</strong>}<p>{copy.verifyDetail}</p></div>
          </div>
          <div className="account-actions">
            <Button variant="primary" onClick={() => void perform(account.refreshVerification)} disabled={account.busy}>{copy.check}</Button>
            <Button onClick={() => void perform(account.resendVerification, 'verificationSent', 'sendFailure')} disabled={account.busy || resendSeconds > 0}>
              {resendSeconds > 0
                ? copy.resendWait + ' ' + new Intl.NumberFormat(locale, { style: 'unit', unit: 'second' }).format(resendSeconds)
                : copy.resend}
            </Button>
            {signOut}
          </div>
        </>}
        {account.status === 'signed-out' && <>
          <p className="account-help">{mode === 'reset' ? copy.resetDetail : copy.connect}</p>
          {mode !== 'reset' && <>
            <Button className="account-google-btn" disabled={account.busy} onClick={() => void perform(account.signInWithGoogle)}>
              <svg className="account-google-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z" />
                <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z" />
              </svg>
              <span>{copy.googleSignIn}</span>
            </Button>
            <div className="account-divider" aria-hidden="true"><span>{copy.orDivider}</span></div>
          </>}
          <form className="account-form" onSubmit={handleSubmit}>
            <label className="account-field">
              <span>{copy.email}</span>
              <input ref={emailInput} name="email" type="email" autoComplete={mode === 'sign-in' ? 'username' : 'email'}
                required value={email} onChange={event => setEmail(event.target.value)} disabled={account.busy} />
            </label>
            {mode !== 'reset' && <div className="account-field">
              <label htmlFor="healthy-account-password">{copy.password}</label>
              <div className="account-password">
                <input id="healthy-account-password" name="password" type={showPassword ? 'text' : 'password'}
                  required minLength={mode === 'sign-up' ? 6 : undefined} value={password} disabled={account.busy}
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  aria-describedby={mode === 'sign-up' ? 'healthy-account-password-hint' : undefined}
                  onChange={event => setPassword(event.target.value)} />
                <Button className="account-password-toggle" variant="quiet" onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? copy.hide : copy.show} disabled={account.busy}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </Button>
              </div>
              {mode === 'sign-up' && <small id="healthy-account-password-hint">{copy.passwordHint}</small>}
            </div>}
            <Button variant="primary" type="submit" disabled={account.busy}>
              {account.busy ? <LoaderCircle className="account-spinner" size={16} aria-hidden="true" />
                : mode === 'reset' ? <Mail size={16} aria-hidden="true" /> : <LockKeyhole size={16} aria-hidden="true" />}
              {mode === 'reset' ? copy.submitReset : title}
            </Button>
          </form>
          <div className="account-switch">
            {mode === 'reset' ?
              <Button className="account-text-button" variant="quiet" onClick={() => changeMode('sign-in')} disabled={account.busy}>{copy.back}</Button>
              : <>
                {mode === 'sign-in' && <Button className="account-text-button" variant="quiet" onClick={() => changeMode('reset')} disabled={account.busy}>{copy.forgot}</Button>}
                <span>{mode === 'sign-in' ? copy.newAccount : copy.haveAccount}
                  <Button className="account-text-button" variant="quiet" onClick={() => changeMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
                    disabled={account.busy}>{mode === 'sign-in' ? copy.signUp : copy.signIn}</Button>
                </span>
              </>}
          </div>
        </>}
      </div>
      {feedback && <p className={`account-feedback account-feedback-${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>{copy[feedback.key]}</p>}
    </div>
  </Dialog>
}

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Cloud, Download, HardDrive, RefreshCw, Upload } from 'lucide-react'
import type { AccountController } from './account'
import { decodeBackup, encodeBackup, maxBackupBytes, type BackupData } from './backup-model'
import { readCloudBackup, writeCloudBackup, type CloudBackup } from './cloud-backup'
import { useI18n } from './i18n'
import { Button, Card } from './ui'
import './data-backup.css'

type DataBackupProps = {
  account: AccountController
  local: BackupData
  onRestore: (incoming: BackupData) => void
  onAccount: () => void
}

function errorKey(error: unknown) {
  if (error instanceof Error && error.message === 'backup-too-large') return 'Bản sao lưu vượt quá dung lượng hỗ trợ.'
  if (error instanceof Error && error.message === 'backup-conflict') return 'Thiết bị khác vừa cập nhật bản sao lưu. Tải lại rồi kiểm tra trước khi lưu.'
  return 'Thao tác sao lưu thất bại. Hãy thử lại.'
}

export function DataBackup({ account, local, onRestore, onAccount }: DataBackupProps) {
  const { t } = useI18n()
  const fileInput = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')

  function download() {
    try {
      const url = URL.createObjectURL(new Blob([encodeBackup(local)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'healthycalculator-backup-' + new Date().toISOString().slice(0, 10) + '.json'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('Đã tạo tệp sao lưu.')
    } catch (error) {
      setNotice(errorKey(error))
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (file.size > maxBackupBytes) { setNotice('Bản sao lưu vượt quá dung lượng hỗ trợ.'); return }
    try {
      onRestore(decodeBackup(await file.text()))
      setNotice('Đã nhập dữ liệu. Các mục chỉ có trên máy này vẫn được giữ.')
    } catch {
      setNotice('Tệp này không phải bản sao lưu HealthyCalculator hợp lệ.')
    }
  }

  return <div className="backup-grid">
    <Card className="card-inner backup-card">
      <span className="panel-icon"><HardDrive size={20} /></span>
      <h2>{t('Sao lưu bằng tệp')}</h2>
      <p>{t('Tải xuống khẩu phần, nhật ký và công thức. Giữ tệp riêng tư và nhập lại trên thiết bị khác khi cần.')}</p>
      <div className="backup-actions">
        <Button variant="primary" onClick={download}><Download size={16} /> {t('Tải tệp sao lưu')}</Button>
        <Button onClick={() => fileInput.current?.click()}><Upload size={16} /> {t('Nhập tệp')}</Button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      {notice && <p className="backup-feedback" role="status">{t(notice)}</p>}
    </Card>
    <CloudPanel key={account.uid ?? account.status} account={account} local={local} onRestore={onRestore} onAccount={onAccount} />
  </div>
}

function CloudPanel({ account, local, onRestore, onAccount }: DataBackupProps) {
  const { t, formatDate } = useI18n()
  const [remote, setRemote] = useState<CloudBackup | null>()
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState('')
  const { db, uid, status } = account
  const verified = status === 'signed-in' && db && uid
  const hasLocal = local.plan.length + local.journal.length + local.recipes.length > 0

  useEffect(() => {
    if (!verified || !db || !uid) return
    let current = true
    setLoading(true)
    void readCloudBackup(db, uid).then(
      backup => { if (current) setRemote(backup) },
      () => { if (current) setNotice('Không thể đọc bản sao lưu. Hãy thử lại.') },
    ).finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [attempt, db, uid, verified])

  function reload() {
    setNotice('')
    setAttempt(value => value + 1)
  }

  async function save() {
    if (!verified || !db || !uid || remote === undefined || busy || loading || !hasLocal) return
    setBusy(true)
    setNotice('')
    try {
      setRemote(await writeCloudBackup(db, uid, encodeBackup(local), remote?.revision ?? 0))
      setNotice('Đã sao lưu vào tài khoản.')
    } catch (error) {
      setNotice(errorKey(error))
      if (error instanceof Error && error.message === 'backup-conflict') setRemote(undefined)
    } finally {
      setBusy(false)
    }
  }

  function restore(text: string) {
    try {
      onRestore(decodeBackup(text))
      setNotice('Đã nhập dữ liệu. Các mục chỉ có trên máy này vẫn được giữ.')
    } catch {
      setNotice('Không thể đọc bản sao lưu. Hãy thử lại.')
    }
  }

  return <Card className="card-inner backup-card">
    <span className="panel-icon"><Cloud size={21} /></span>
    <h2>{t('Sao lưu vào tài khoản')}</h2>
    {verified ? <>
      <p>{t('Chỉ gửi dữ liệu khi bạn bấm Sao lưu. Khi khôi phục, app gộp dữ liệu vào trình duyệt và giữ các mục chỉ có trên máy này.')}</p>
      <p className="backup-meta">{loading ? t('Đang kiểm tra bản sao lưu…') : remote
        ? t('Sao lưu gần nhất · {date}', { date: formatDate(new Date(remote.savedAt), { dateStyle: 'medium', timeStyle: 'short' }) })
        : remote === null ? t('Tài khoản này chưa có bản sao lưu.') : t('Chưa đọc được trạng thái sao lưu.')}</p>
      <div className="backup-actions">
        <Button variant="primary" disabled={!hasLocal || remote === undefined || loading || busy} onClick={() => void save()}><Cloud size={16} /> {t('Sao lưu')}</Button>
        {remote && <Button disabled={loading || busy} onClick={() => restore(remote.current)}>{t('Khôi phục bản mới nhất')}</Button>}
        {remote?.previous && <Button variant="quiet" disabled={loading || busy} onClick={() => restore(remote.previous!)}>{t('Khôi phục bản trước')}</Button>}
        <Button variant="icon" disabled={loading || busy} onClick={reload} aria-label={t('Tải lại trạng thái sao lưu')}><RefreshCw size={15} /></Button>
      </div>
    </> : <>
      <p>{status === 'unconfigured' ? t('Đăng nhập đang chờ kết nối dịch vụ. Bạn có thể dùng tệp sao lưu ngay.') : t('Dùng email đã xác minh để sao lưu và lấy lại dữ liệu trên thiết bị khác.')}</p>
      <Button onClick={onAccount}>{t('Mở tài khoản')}</Button>
    </>}
    {notice && <p className="backup-feedback" role="status">{t(notice)}</p>}
  </Card>
}

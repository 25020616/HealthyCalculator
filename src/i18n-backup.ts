import type { Translations } from './i18n'

export const backupTranslations: Translations = {
  'Dữ liệu của tôi': ['My data', 'マイデータ', '내 데이터'],
  'Lưu và': ['Save and', '保存と', '저장하고'],
  'khôi phục.': ['restore.', '復元。', '복원하기.'],
  'Tạo bản sao để lấy lại khẩu phần, nhật ký và công thức khi đổi thiết bị.': [
    'Create a backup to recover portions, journal entries, and recipes when you switch devices.',
    '端末を替えるときに分量、記録、レシピを引き継げるよう、バックアップを作成しましょう。',
    '기기를 바꿀 때 분량, 기록, 레시피를 복원할 수 있도록 백업하세요.',
  ],
  'Sao lưu dữ liệu': ['Data backups', 'データのバックアップ', '데이터 백업'],
  'Sao lưu bằng tệp': ['Back up to a file', 'ファイルにバックアップ', '파일로 백업'],
  'Tải xuống khẩu phần, nhật ký và công thức. Giữ tệp riêng tư và nhập lại trên thiết bị khác khi cần.': [
    'Download your portions, journal entries, and recipes. Keep the file private and import it on another device when needed.',
    '分量、記録、レシピをダウンロードできます。ファイルは共有せず、必要に応じて別の端末に読み込んでください。',
    '분량, 기록, 레시피를 내려받으세요. 파일은 개인적으로 보관하고 필요할 때 다른 기기에서 가져올 수 있어요.',
  ],
  'Tải tệp sao lưu': ['Download backup', 'バックアップをダウンロード', '백업 다운로드'],
  'Nhập tệp': ['Import file', 'ファイルを読み込む', '파일 가져오기'],
  'Bản sao lưu vượt quá dung lượng hỗ trợ.': [
    'The backup is larger than the supported size.', 'バックアップが対応サイズを超えています。', '백업 파일이 지원되는 크기를 초과했어요.',
  ],
  'Thiết bị khác vừa cập nhật bản sao lưu. Tải lại rồi kiểm tra trước khi lưu.': [
    'Another device just updated the backup. Refresh and review it before saving.',
    '別の端末がバックアップを更新しました。保存する前に再読み込みして確認してください。',
    '다른 기기에서 백업을 업데이트했어요. 저장하기 전에 새로고침하고 확인해 주세요.',
  ],
  'Thao tác sao lưu thất bại. Hãy thử lại.': ['Backup failed. Try again.', 'バックアップに失敗しました。もう一度お試しください。', '백업에 실패했어요. 다시 시도해 주세요.'],
  'Đã tạo tệp sao lưu.': ['Backup file created.', 'バックアップファイルを作成しました。', '백업 파일을 만들었어요.'],
  'Đã nhập dữ liệu. Các mục chỉ có trên máy này vẫn được giữ.': [
    'Data imported. Items stored only on this device were kept.',
    'データを読み込みました。この端末にだけある項目も保持されています。',
    '데이터를 가져왔어요. 이 기기에만 있던 항목은 그대로 유지했어요.',
  ],
  'Tệp này không phải bản sao lưu HealthyCalculator hợp lệ.': [
    'This file is not a valid HealthyCalculator backup.',
    'このファイルは HealthyCalculator の有効なバックアップではありません。',
    '이 파일은 올바른 HealthyCalculator 백업 파일이 아니에요.',
  ],
  'Không thể đọc bản sao lưu. Hãy thử lại.': ['Could not read the backup. Try again.', 'バックアップを読み込めませんでした。もう一度お試しください。', '백업을 읽을 수 없었어요. 다시 시도해 주세요.'],
  'Đã sao lưu vào tài khoản.': ['Backed up to your account.', 'アカウントにバックアップしました。', '계정에 백업했어요.'],
  'Sao lưu vào tài khoản': ['Back up to your account', 'アカウントにバックアップ', '계정에 백업'],
  'Chỉ gửi dữ liệu khi bạn bấm Sao lưu. Khi khôi phục, app gộp dữ liệu vào trình duyệt và giữ các mục chỉ có trên máy này.': [
    'Data is sent only when you select Back up. Restoring merges the backup with this browser’s data and keeps items stored only on this device.',
    '「バックアップ」を押したときだけデータが送信されます。復元するとブラウザーのデータに統合され、この端末にだけある項目も保持されます。',
    '백업을 누를 때만 데이터를 전송해요. 복원하면 백업을 이 브라우저의 데이터와 합치고 이 기기에만 있는 항목은 유지해요.',
  ],
  'Đang kiểm tra bản sao lưu…': ['Checking backup…', 'バックアップを確認中…', '백업 확인 중…'],
  'Sao lưu gần nhất · {date}': ['Last backup · {date}', '前回のバックアップ · {date}', '최근 백업 · {date}'],
  'Tài khoản này chưa có bản sao lưu.': ['This account has no backup yet.', 'このアカウントにはまだバックアップがありません。', '이 계정에 아직 백업이 없어요.'],
  'Chưa đọc được trạng thái sao lưu.': ['Backup status is unavailable.', 'バックアップ状況を取得できませんでした。', '백업 상태를 확인하지 못했어요.'],
  'Sao lưu': ['Back up', 'バックアップ', '백업'],
  'Khôi phục bản mới nhất': ['Restore latest backup', '最新のバックアップを復元', '최신 백업 복원'],
  'Khôi phục bản trước': ['Restore previous backup', '一つ前のバックアップを復元', '이전 백업 복원'],
  'Tải lại trạng thái sao lưu': ['Refresh backup status', 'バックアップ状況を再読み込み', '백업 상태 새로고침'],
  'Đăng nhập đang chờ kết nối dịch vụ. Bạn có thể dùng tệp sao lưu ngay.': [
    'Sign-in is pending a service connection. You can use backup files now.',
    'ログインにはサービスへの接続が必要です。バックアップファイルは今すぐ利用できます。',
    '로그인 서비스 연결을 기다리고 있어요. 백업 파일은 지금도 사용할 수 있어요.',
  ],
  'Dùng email đã xác minh để sao lưu và lấy lại dữ liệu trên thiết bị khác.': [
    'Use a verified email address to back up your data and recover it on another device.',
    '確認済みのメールアドレスでデータをバックアップし、別の端末で復元できます。',
    '인증한 이메일로 데이터를 백업하고 다른 기기에서 복원할 수 있어요.',
  ],
  'Mở tài khoản': ['Open account', 'アカウントを開く', '계정 열기'],
}

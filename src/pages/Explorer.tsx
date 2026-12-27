import { PageHead } from '../components/common/ui'
import { FileManager } from '../components/file-manager/FileManager'
import { useApp } from '../hooks/useApp'

export default function Explorer() {
  const { isAdmin } = useApp()
  return (
    <>
      <PageHead eyebrow="Project Explorer" title="Jelajahi arsip digital." crumb="Explorer">{isAdmin && 'Anda masuk sebagai admin: semua file terlihat dan bisa dikelola.'}</PageHead>
      <FileManager base="/explorer" canEdit={isAdmin} />
    </>
  )
}

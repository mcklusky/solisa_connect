import DemoDashboard from '../../src/components/demo-dashboard';
import Logo from '../../src/components/logo';
import { Button } from '../../src/components/ui';

export default function DemoPage() {
  return <>
    <header className="flex items-center justify-between gap-4 bg-rail px-4 py-3 text-rail-ink sm:px-8"><Logo onDark priority className="w-16" /><p className="text-sm max-sm:hidden"><strong>Sample data.</strong> The people and messages here are made up, and nothing you do is saved.</p><Button href="/login" variant="secondary" size="sm">Sign in</Button></header>
    <p className="bg-warn-tint px-4 py-2 text-center text-sm text-warn sm:hidden"><strong>Sample data.</strong> Nothing here is real or saved.</p>
    <main className="mx-auto max-w-[76rem] px-4 py-6 sm:px-8 sm:py-8"><DemoDashboard /></main>
  </>;
}

import { TopNav } from './TopNav';
import { Footer } from './Footer';

export function WorkspaceLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7]">
      <TopNav />
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 lg:py-10"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}

import { TopNav } from './TopNav';
import { Footer } from './Footer';

export function WorkspaceLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7]">
      <TopNav />
      <main
        id="main-content"
        className="mx-auto w-full max-w-[920px] flex-1 px-4 py-10 sm:px-6 sm:py-12"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}

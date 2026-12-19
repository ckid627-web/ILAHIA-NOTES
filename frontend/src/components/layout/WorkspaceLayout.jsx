import { TopNav } from './TopNav';
import { Footer } from './Footer';

export function WorkspaceLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7]">
      <TopNav />
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1080px] flex-1 px-5 py-10 sm:px-8 lg:py-12"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}

import { Outlet } from "react-router"
import AdminSidebar from "./AdminSidebar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import logocki from "@/assets/ckigroup.svg"

export default function AdminLayout() {
  return (
    <div className="flex min-h-svh">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <AdminSidebar />
      </div>

      {/* Mobile sidebar */}
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="fixed left-3 top-3 z-40"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <AdminSidebar />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main content — min-w-0 supaya tabel lebar tidak melebarkan halaman;
          yang di-scroll horizontal hanya container tabel (ui/table). */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="md:hidden flex h-16 items-center justify-center border-b bg-card">
          <div className="flex items-center gap-2 font-bold">
            <img src={logocki} alt="CKI" className="h-8 w-auto" />
            <span className="text-sm">CKI</span>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

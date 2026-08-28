import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Activity, TrendingUp, DollarSign } from "lucide-react"

const stats = [
  {
    title: "Total Users",
    value: "8,249",
    change: "+12.5%",
    trend: "up",
    icon: Users,
  },
  {
    title: "Active Sessions",
    value: "1,423",
    change: "+8.2%",
    trend: "up",
    icon: Activity,
  },
  {
    title: "Revenue",
    value: "$48,290",
    change: "+23.1%",
    trend: "up",
    icon: DollarSign,
  },
  {
    title: "Growth Rate",
    value: "14.7%",
    change: "+2.4%",
    trend: "up",
    icon: TrendingUp,
  },
]

const recentActivity = [
  { user: "John Doe", action: "created a new project", time: "2 minutes ago" },
  { user: "Jane Smith", action: "updated profile settings", time: "15 minutes ago" },
  { user: "Bob Johnson", action: "upgraded to Pro plan", time: "1 hour ago" },
  { user: "Alice Brown", action: "deleted an old file", time: "3 hours ago" },
  { user: "Charlie Wilson", action: "joined the platform", time: "6 hours ago" },
]

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Welcome back! Here&apos;s an overview of your platform.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <stat.icon className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                {stat.change} from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((item, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 text-sm"
                >
                  <div className="h-2 w-2 mt-1.5 rounded-full bg-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p>
                      <span className="font-medium">{item.user}</span>{" "}
                      <span className="text-muted-foreground">
                        {item.action}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {[
                { label: "Invite New Users", desc: "Send invitations via email" },
                { label: "Generate Report", desc: "Export platform analytics" },
                { label: "Update Settings", desc: "Configure system preferences" },
                { label: "View Logs", desc: "Check system activity logs" },
              ].map((action) => (
                <button
                  key={action.label}
                  className="flex items-center justify-between rounded-lg border p-3 text-left transition-colors hover:bg-muted"
                >
                  <div>
                    <p className="text-sm font-medium">{action.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {action.desc}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <svg
                      className="h-4 w-4 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

import { useStats } from "@/hooks/use-stats";
import { Layout } from "@/components/layout";
import { StatsCard } from "@/components/stats-card";
import { 
  BookOpen, 
  BrainCircuit, 
  CheckCircle2, 
  Clock,
  Play
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: stats, isLoading } = useStats();

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-bold text-gray-900">
              Welcome back
            </h1>
            <p className="text-muted-foreground mt-1">
              Here's your progress overview for today.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/add">
              <Button variant="outline" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Add Question
              </Button>
            </Link>
            <Link href="/test/create">
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Play className="w-4 h-4" />
                Start Session
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl w-full" />
            ))
          ) : (
            <>
              <StatsCard 
                title="Total Questions" 
                value={stats?.totalQuestions || 0}
                icon={BookOpen}
              />
              <StatsCard 
                title="Due for Review" 
                value={stats?.dueQuestions || 0}
                icon={Clock}
                className="border-amber-100 bg-amber-50/30"
              />
              <StatsCard 
                title="Tests Completed" 
                value={stats?.totalTestsTaken || 0}
                icon={CheckCircle2}
              />
              <StatsCard 
                title="Mastery Rate" 
                value={`${Math.round(stats?.masteryRate || 0)}%`}
                icon={BrainCircuit}
              />
            </>
          )}
        </div>

        {/* Recent Activity / Next Up Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display font-bold text-lg">Quick Actions</h3>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <Link href="/test/create?mode=due">
                <div className="group p-4 border rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h4 className="font-semibold text-gray-900">Review Due Cards</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    {stats?.dueQuestions || 0} questions are scheduled for review.
                  </p>
                </div>
              </Link>
              
              <Link href="/test/create?mode=wrong_only">
                <div className="group p-4 border rounded-xl hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer">
                  <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <h4 className="font-semibold text-gray-900">Retry Mistakes</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    Focus on questions you've gotten wrong recently.
                  </p>
                </div>
              </Link>
            </div>
          </div>

          <div className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-xl">
            <h3 className="font-display font-bold text-lg mb-4">Pro Tip</h3>
            <p className="text-gray-300 mb-6 leading-relaxed">
              Spaced repetition is most effective when you review consistently. 
              Try to clear your "Due" queue every day for best retention.
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span>System active</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

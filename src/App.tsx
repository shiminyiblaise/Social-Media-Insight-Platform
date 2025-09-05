import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MetricCard } from '@/components/analytics/MetricCard'
import { LineChart } from '@/components/analytics/LineChart'
import { BarChart } from '@/components/analytics/BarChart'
import { DonutChart } from '@/components/analytics/DonutChart'
import { PlatformFilter } from '@/components/analytics/PlatformFilter'
import { PostsTable } from '@/components/analytics/PostsTable'
import { blink } from '@/blink/client'
import { Platform, AnalyticsData, Post, MetricsSummary } from '@/types/analytics'
import { 
  Users, 
  Heart, 
  Eye, 
  TrendingUp,
  Download,
  RefreshCw,
  BarChart3,
  Calendar
} from 'lucide-react'

function App() {
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load platforms
      const platformsData = await blink.db.platforms.list({
        orderBy: { name: 'asc' }
      })
      setPlatforms(platformsData)
      setSelectedPlatforms(platformsData.map(p => p.id))

      // Load analytics data
      const analyticsResponse = await blink.db.analyticsData.list({
        orderBy: { date: 'desc' },
        limit: 100
      })
      setAnalyticsData(analyticsResponse)

      // Load posts
      const postsResponse = await blink.db.posts.list({
        orderBy: { postedAt: 'desc' },
        limit: 20
      })
      setPosts(postsResponse)

    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredAnalyticsData = useMemo(() => {
    return analyticsData.filter(data => selectedPlatforms.includes(data.platformId))
  }, [analyticsData, selectedPlatforms])

  const filteredPosts = useMemo(() => {
    return posts.filter(post => selectedPlatforms.includes(post.platformId))
  }, [posts, selectedPlatforms])

  const metricsSummary = useMemo((): MetricsSummary => {
    const latestFollowers = filteredAnalyticsData
      .filter(d => d.metricType === 'followers')
      .reduce((acc, curr) => {
        if (!acc[curr.platformId] || curr.date > acc[curr.platformId].date) {
          acc[curr.platformId] = curr
        }
        return acc
      }, {} as Record<string, AnalyticsData>)

    const totalFollowers = Object.values(latestFollowers).reduce((sum, data) => sum + data.value, 0)

    const latestEngagement = filteredAnalyticsData
      .filter(d => d.metricType === 'engagement')
      .reduce((sum, data) => sum + data.value, 0)

    const totalReach = filteredPosts.reduce((sum, post) => sum + post.reach, 0)
    const avgEngagementRate = filteredPosts.length > 0 
      ? filteredPosts.reduce((sum, post) => sum + post.engagementRate, 0) / filteredPosts.length 
      : 0

    return {
      totalFollowers,
      totalEngagement: latestEngagement,
      totalReach,
      engagementRate: avgEngagementRate,
      followerGrowth: 3.2, // Mock calculation
      engagementGrowth: 12.5 // Mock calculation
    }
  }, [filteredAnalyticsData, filteredPosts])

  const chartData = useMemo(() => {
    // Group by platform and date for line chart
    const lineChartData = filteredAnalyticsData
      .filter(d => d.metricType === 'followers')
      .map(d => ({
        date: d.date,
        value: d.value,
        platform: platforms.find(p => p.id === d.platformId)?.name || d.platformId
      }))

    // Engagement by platform for bar chart
    const engagementByPlatform = platforms.map(platform => {
      const platformEngagement = filteredAnalyticsData
        .filter(d => d.platformId === platform.id && d.metricType === 'engagement')
        .reduce((sum, d) => sum + d.value, 0)
      
      return {
        label: platform.name,
        value: platformEngagement,
        color: platform.color
      }
    }).filter(d => selectedPlatforms.includes(platforms.find(p => p.name === d.label)?.id || ''))

    // Audience distribution for donut chart
    const audienceData = platforms.map(platform => {
      const platformFollowers = filteredAnalyticsData
        .filter(d => d.platformId === platform.id && d.metricType === 'followers')
        .reduce((max, curr) => curr.value > max ? curr.value : max, 0)
      
      return {
        label: platform.name,
        value: platformFollowers,
        color: platform.color
      }
    }).filter(d => d.value > 0 && selectedPlatforms.includes(platforms.find(p => p.name === d.label)?.id || ''))

    return {
      lineChart: lineChartData,
      barChart: engagementByPlatform,
      donutChart: audienceData
    }
  }, [filteredAnalyticsData, platforms, selectedPlatforms])

  const handlePlatformToggle = (platformId: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(platformId)
        ? prev.filter(id => id !== platformId)
        : [...prev, platformId]
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Loading analytics data...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-primary" />
                Social Media Insights
              </h1>
              <p className="text-muted-foreground">
                Comprehensive analytics platform for social media performance tracking
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={loadData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-6">
        {/* Platform Filters */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Platform Filters</h2>
            <Badge variant="secondary">
              {selectedPlatforms.length} of {platforms.length} platforms
            </Badge>
          </div>
          <PlatformFilter
            platforms={platforms}
            selectedPlatforms={selectedPlatforms}
            onPlatformToggle={handlePlatformToggle}
          />
        </div>

        {/* Analytics Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
            <TabsTrigger value="audience">Audience</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Key Metrics */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                title="Total Followers"
                value={metricsSummary.totalFollowers}
                change={metricsSummary.followerGrowth}
                icon={<Users className="h-4 w-4" />}
              />
              <MetricCard
                title="Total Engagement"
                value={metricsSummary.totalEngagement}
                change={metricsSummary.engagementGrowth}
                icon={<Heart className="h-4 w-4" />}
              />
              <MetricCard
                title="Total Reach"
                value={metricsSummary.totalReach}
                change={8.1}
                icon={<Eye className="h-4 w-4" />}
              />
              <MetricCard
                title="Avg Engagement Rate"
                value={`${metricsSummary.engagementRate.toFixed(1)}%`}
                change={-2.3}
                icon={<TrendingUp className="h-4 w-4" />}
              />
            </div>

            {/* Follower Growth Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Follower Growth Trends</CardTitle>
                <CardDescription>
                  Track your audience growth across platforms over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LineChart data={chartData.lineChart} height={350} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="engagement" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Engagement by Platform */}
              <Card>
                <CardHeader>
                  <CardTitle>Engagement by Platform</CardTitle>
                  <CardDescription>
                    Compare engagement performance across social platforms
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <BarChart data={chartData.barChart} height={300} />
                </CardContent>
              </Card>

              {/* Audience Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Audience Distribution</CardTitle>
                  <CardDescription>
                    Breakdown of your follower base across platforms
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <DonutChart data={chartData.donutChart} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="audience" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Audience Demographics</CardTitle>
                <CardDescription>
                  Detailed breakdown of your audience across platforms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 lg:grid-cols-2">
                  <DonutChart 
                    data={chartData.donutChart} 
                    width={400} 
                    height={300}
                  />
                  <div className="space-y-4">
                    <h3 className="font-semibold">Platform Performance</h3>
                    {chartData.donutChart.map((platform, index) => (
                      <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: platform.color }}
                          />
                          <span className="font-medium">{platform.label}</span>
                        </div>
                        <span className="text-lg font-bold">
                          {platform.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Content</CardTitle>
                <CardDescription>
                  Analyze your best performing posts across all platforms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PostsTable posts={filteredPosts} platforms={platforms} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default App
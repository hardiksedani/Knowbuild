import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Star, Clock, Users, Search } from "lucide-react";
import { supabase } from "@/integration/supabase/client"; // ✅ fixed folder name
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@/assets/hero-sports.jpeg";
import turf1 from "@/assets/turf-1.jpeg";
import turf2 from "@/assets/turf-2.jpeg";
import turf3 from "@/assets/turf-3.jpeg";
import turf4 from "@/assets/turf-4.jpeg";

interface Turf {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  price_per_hour: number;
  rating: number;
  total_reviews: number;
  amenities: string[];
  images: string[];
  sport_type: string;
}

const Home = () => {
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // ✅ updated to accept both .jpg and .jpeg
  const imageMap: { [key: string]: string } = {
    "turf-1.jpg": turf1,
    "turf-2.jpg": turf2,
    "turf-3.jpg": turf3,
    "turf-4.jpg": turf4,
    "turf-1.jpeg": turf1,
    "turf-2.jpeg": turf2,
    "turf-3.jpeg": turf3,
    "turf-4.jpeg": turf4,
  };

  useEffect(() => {
    checkUser();
    fetchTurfs();
  }, []);

  const checkUser = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) console.error("Auth error:", error.message);
    setUser(data?.user || null);
  };

  const fetchTurfs = async () => {
    try {
      const { data, error } = await supabase
        .from("turfs")
        .select("*")
        .order("rating", { ascending: false });

      if (error) throw error;

      console.log("✅ Turfs fetched:", data); // <-- debugging log
      setTurfs(data || []);
    } catch (error: any) {
      console.error("❌ Error fetching turfs:", error.message || error);
      toast({
        title: "Error",
        description: "Failed to load turfs. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      });
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const filteredTurfs = turfs.filter(
    (turf) =>
      turf.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      turf.sport_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      turf.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary">TurfBooker</h1>
          <nav className="flex items-center gap-4">
            {user ? (
              <>
                <Button variant="ghost" onClick={() => navigate("/bookings")}>
                  My Bookings
                </Button>
                <Button variant="outline" onClick={handleSignOut}>
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate("/auth")}>
                  Login
                </Button>
                <Button variant="default" onClick={() => navigate("/auth")}>
                  Register
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 bg-gradient-to-r from-primary/10 to-accent/10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="relative container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">
            Book Your Perfect
            <span className="text-primary"> Sports Turf</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Find and book premium sports facilities in your city. From football
            fields to tennis courts, we have the perfect venue for your game.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search by sport, location, or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="hero" size="lg">
              Search Turfs
            </Button>
          </div>
        </div>
      </section>

      {/* Turfs Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-bold mb-4">Available Turfs in Mumbai</h3>
            <p className="text-muted-foreground">
              Choose from our premium sports facilities
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredTurfs.map((turf) => (
              <Card
                key={turf.id}
                className="overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={imageMap[turf.images[0]] || turf1}
                    alt={turf.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground">
                    ₹{turf.price_per_hour}/hr
                  </Badge>
                </div>

                <CardHeader className="pb-3">
                  <CardTitle className="text-lg line-clamp-1">{turf.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {turf.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span className="line-clamp-1">{turf.address}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-medium">{turf.rating}</span>
                      <span className="text-sm text-muted-foreground">
                        ({turf.total_reviews} reviews)
                      </span>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {turf.sport_type}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {turf.amenities.slice(0, 3).map((amenity, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {amenity}
                      </Badge>
                    ))}
                    {turf.amenities.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{turf.amenities.length - 3} more
                      </Badge>
                    )}
                  </div>

                  <Button
                    variant="booking"
                    className="w-full"
                    onClick={() => {
                      if (user) {
                        navigate(`/book/${turf.id}`);
                      } else {
                        toast({
                          title: "Login Required",
                          description: "Please login to book a turf.",
                          variant: "destructive",
                        });
                        navigate("/auth");
                      }
                    }}
                  >
                    <Clock className="h-4 w-4 mr-2" />
                    Book Now
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredTurfs.length === 0 && (
            <div className="text-center py-12">
              <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h4 className="text-xl font-semibold mb-2">No turfs found</h4>
              <p className="text-muted-foreground">
                Try adjusting your search terms or check back later.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;

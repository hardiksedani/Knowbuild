import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calender";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integration/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, isAfter, isBefore, startOfDay } from "date-fns";
import { 
  CalendarIcon, 
  Clock, 
  MapPin, 
  Star, 
  Users, 
  CreditCard, 
  CheckCircle,
  ArrowLeft,
  Loader2,
  Phone,
  User,
  Verified
} from "lucide-react";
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
  available_hours_start: string;
  available_hours_end: string;
}

const BookTurf = () => {
  const { turfId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [turf, setTurf] = useState<Turf | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("venue");
  const [step, setStep] = useState(1); // 1: Details, 2: OTP, 3: Payment, 4: Confirmation
  const [otp, setOtp] = useState("");
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [bookingId, setBookingId] = useState("");

  const imageMap: { [key: string]: string } = {
    'turf-1.jpeg': turf1,
    'turf-2.jpeg': turf2,
    'turf-3.jpeg': turf3,
    'turf-4.jpeg': turf4,
  };

  useEffect(() => {
    if (turfId) {
      fetchTurf();
    }
  }, [turfId]);

  const fetchTurf = async () => {
    try {
      const { data, error } = await supabase
        .from('turfs')
        .select('*')
        .eq('id', turfId)
        .single();

      if (error) throw error;
      setTurf(data);
    } catch (error) {
      console.error('Error fetching turf:', error);
      toast({
        title: "Error",
        description: "Failed to load turf details.",
        variant: "destructive",
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const generateTimeSlots = () => {
    if (!turf) return [];
    
    const slots = [];
    const startHour = parseInt(turf.available_hours_start.split(':')[0]);
    const endHour = parseInt(turf.available_hours_end.split(':')[0]);
    
    for (let hour = startHour; hour < endHour; hour++) {
      const startTime = `${hour.toString().padStart(2, '0')}:00`;
      const endTime = `${(hour + 1).toString().padStart(2, '0')}:00`;
      slots.push(`${startTime} - ${endTime}`);
    }
    
    return slots;
  };

  const handleBooking = async () => {
    if (!selectedDate || !selectedTimeSlot || !customerName || !customerPhone || !turf) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields.",
        variant: "destructive",
      });
      return;
    }

    setIsBooking(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const [startTime] = selectedTimeSlot.split(' - ');
      const [endTime] = selectedTimeSlot.split(' - ');

      const { data, error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          turf_id: turf.id,
          booking_date: format(selectedDate, 'yyyy-MM-dd'),
          start_time: startTime,
          end_time: endTime,
          total_amount: turf.price_per_hour,
          customer_name: customerName,
          customer_phone: customerPhone,
          payment_method: paymentMethod,
          status: 'pending',
          payment_status: 'pending'
        })
        .select()
        .single();

      if (error) throw error;
      
      setBookingId(data.id);
      
      // Generate OTP (simulate)
      const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // In a real app, you would send OTP via SMS service
      toast({
        title: "OTP Sent",
        description: `OTP sent to ${customerPhone}. Use: ${generatedOtp}`,
      });
      
      await supabase.from("otp_verifications").delete().eq("phone", customerPhone);
      // Store OTP in database (in real app, this would be handled by SMS service)
      await supabase.from('otp_verifications').insert({
          phone: customerPhone.replace(/\D/g, ""),
          otp: generatedOtp,
          verified: false,
          expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
        });
      
      setStep(2);
    } catch (error: any) {
      console.error('Booking error:', error);
      toast({
        title: "Booking failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsBooking(false);
    }
  };

  const handleOtpVerification = async () => {
    if (!otp || otp.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter a valid 6-digit OTP.",
        variant: "destructive",
      });
      return;
    }

    setIsVerifyingOtp(true);
    
    try {
      const normalizedPhone = customerPhone.replace(/\D/g, "");
      const { data, error } = await supabase
        .from('otp_verifications')
        .select('*')
        .eq('phone', normalizedPhone)
        .eq('otp', otp)
        .eq('verified', false)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) throw new Error("Invalid or expired OTP");

      // ✅ Mark OTP verified
      await supabase.from("otp_verifications").update({ verified: true }).eq("id", data.id);

      // ✅ Mark booking verified
      if (bookingId) {
      await supabase.from("bookings").update({ otp_verified: true }).eq("id", bookingId);
      }
      
      toast({
        title: "OTP Verified",
        description: "Phone number verified successfully!",
      });

      setStep(3);
    } catch (error: any) {
      toast({
        title: "Verification failed",
        description: error.message || "Invalid OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handlePayment = async () => {
    try {
      if (paymentMethod === "online") {
        // In a real app, integrate with payment gateway
        toast({
          title: "Payment Gateway",
          description: "Redirecting to payment gateway...",
        });
        
        // Simulate payment success
        setTimeout(() => {
          supabase
            .from('bookings')
            .update({ 
              payment_status: 'paid', 
              status: 'confirmed' 
            })
            .eq('id', bookingId);
          
          setStep(4);
        }, 2000);
      } else {
        // Pay at venue
        await supabase
          .from('bookings')
          .update({ 
            status: 'confirmed',
            payment_status: 'pending' 
          })
          .eq('id', bookingId);
        
        setStep(4);
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Payment failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!turf) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Turf not found</h2>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold text-primary">Book Turf</h1>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Turf Details */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <div className="relative h-64 overflow-hidden rounded-t-lg">
                <img
                  src={imageMap[turf.images[0]] || turf1}
                  alt={turf.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardHeader>
                <CardTitle className="text-2xl">{turf.name}</CardTitle>
                <CardDescription>{turf.description}</CardDescription>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {turf.address}
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    {turf.rating} ({turf.total_reviews} reviews)
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Amenities</h4>
                    <div className="flex flex-wrap gap-2">
                      {turf.amenities.map((amenity, index) => (
                        <Badge key={index} variant="secondary">
                          {amenity}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Operating Hours</h4>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {turf.available_hours_start} - {turf.available_hours_end}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Price</h4>
                    <div className="text-2xl font-bold text-primary">
                      ₹{turf.price_per_hour}/hour
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Booking Form */}
          <div className="space-y-6">
            {step === 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Book This Turf</CardTitle>
                  <CardDescription>
                    Select your preferred date and time
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Select Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={setSelectedDate}
                          disabled={(date) =>
                            isBefore(date, startOfDay(new Date())) ||
                            isAfter(date, addDays(new Date(), 30))
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label>Select Time Slot</Label>
                    <Select value={selectedTimeSlot} onValueChange={setSelectedTimeSlot}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose time slot" />
                      </SelectTrigger>
                      <SelectContent>
                        {generateTimeSlots().map((slot) => (
                          <SelectItem key={slot} value={slot}>
                            {slot}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Separator />

                  <div>
                    <Label htmlFor="customer-name">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        id="customer-name"
                        placeholder="Enter your full name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="customer-phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        id="customer-phone"
                        placeholder="Enter your phone number"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Payment Method</Label>
                    <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="venue" id="venue" />
                        <Label htmlFor="venue">Pay at Venue</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="online" id="online" />
                        <Label htmlFor="online">Pay Online</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <Button 
                    className="w-full" 
                    onClick={handleBooking}
                    disabled={isBooking}
                  >
                    {isBooking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Continue to OTP Verification
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 2 && (
              <Card>
                <CardHeader>
                  <CardTitle>OTP Verification</CardTitle>
                  <CardDescription>
                    Enter the 6-digit code sent to {customerPhone}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    className="text-center text-lg tracking-wider"
                  />
                  <Button 
                    className="w-full" 
                    onClick={handleOtpVerification}
                    disabled={isVerifyingOtp}
                  >
                    {isVerifyingOtp && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Verify OTP
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 3 && (
              <Card>
                <CardHeader>
                  <CardTitle>Payment</CardTitle>
                  <CardDescription>
                    Complete your booking payment
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-muted p-4 rounded-lg space-y-2">
                    <div className="flex justify-between">
                      <span>Turf:</span>
                      <span className="font-medium">{turf.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span className="font-medium">
                        {selectedDate ? format(selectedDate, "PPP") : ""}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Time:</span>
                      <span className="font-medium">{selectedTimeSlot}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Duration:</span>
                      <span className="font-medium">1 hour</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span>₹{turf.price_per_hour}</span>
                    </div>
                  </div>

                  <Button 
                    className="w-full" 
                    onClick={handlePayment}
                    variant={paymentMethod === "online" ? "default" : "secondary"}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    {paymentMethod === "online" ? "Pay Now" : "Confirm Booking"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 4 && (
              <Card>
                <CardHeader className="text-center">
                  <CheckCircle className="h-16 w-16 text-success mx-auto mb-4" />
                  <CardTitle className="text-success">Booking Confirmed!</CardTitle>
                  <CardDescription>
                    Your turf has been successfully booked
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-muted p-4 rounded-lg space-y-2">
                    <div className="flex justify-between">
                      <span>Booking ID:</span>
                      <span className="font-medium">{bookingId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Turf:</span>
                      <span className="font-medium">{turf.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date & Time:</span>
                      <span className="font-medium">
                        {selectedDate ? format(selectedDate, "PPP") : ""} at {selectedTimeSlot}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Payment:</span>
                      <span className="font-medium">
                        {paymentMethod === "online" ? "Paid Online" : "Pay at Venue"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Button 
                      className="w-full" 
                      onClick={() => navigate('/bookings')}
                    >
                      View My Bookings
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full" 
                      onClick={() => navigate('/')}
                    >
                      Book Another Turf
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookTurf;
using Microsoft.AspNetCore.Mvc;

namespace HotelBooking.Web.Controllers
{
    public class AdminController : Controller
    {
        public IActionResult Hotels() => View();
        public IActionResult Users() => View();
        public IActionResult Bookings() => View();
        public IActionResult Payments() => View();
        public IActionResult AddHotel() => View();
    }
}

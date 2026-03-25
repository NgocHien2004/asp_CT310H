using Microsoft.AspNetCore.Mvc;

namespace HotelBooking.Web.Controllers
{
    public class BookingController : Controller
    {
        public IActionResult Index(int hotel, int roomType) { ViewBag.HotelId = hotel; ViewBag.RoomTypeId = roomType; return View(); }
        public IActionResult MyBookings() => View();
    }
}

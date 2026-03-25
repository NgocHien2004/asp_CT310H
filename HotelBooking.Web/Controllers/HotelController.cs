using Microsoft.AspNetCore.Mvc;

namespace HotelBooking.Web.Controllers
{
    public class HotelController : Controller
    {
        public IActionResult Index() => View();
        public IActionResult Detail(int id) { ViewBag.HotelId = id; return View(); }
    }
}

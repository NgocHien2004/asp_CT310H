using Microsoft.AspNetCore.Mvc;

namespace HotelBooking.Web.Controllers
{
    public class PaymentController : Controller
    {
        public IActionResult History() => View();
    }
}

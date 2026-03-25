using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [Route("api/[controller]")][ApiController]
    public class ReviewsController : ControllerBase
    {
        private readonly IReviewService _reviewService;
        public ReviewsController(IReviewService reviewService) { _reviewService = reviewService; }

        [HttpGet][Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetAllReviews() => Ok(new { success = true, data = await _reviewService.GetAllReviewsAsync() });

        [HttpGet("{id}")]
        public async Task<ActionResult> GetReview(int id)
        {
            var review = await _reviewService.GetReviewByIdAsync(id);
            return review == null ? NotFound(new { success = false, message = "Không tìm thấy đánh giá" }) : Ok(new { success = true, data = review });
        }

        [HttpGet("hotel/{hotelId}")]
        public async Task<ActionResult> GetReviewsByHotel(int hotelId) => Ok(new { success = true, data = await _reviewService.GetReviewsByHotelAsync(hotelId) });

        [HttpGet("hotel/{hotelId}/summary")]
        public async Task<ActionResult> GetReviewSummary(int hotelId)
        {
            var summary = await _reviewService.GetReviewSummaryAsync(hotelId);
            return summary == null ? NotFound(new { success = false, message = "Không tìm thấy khách sạn" }) : Ok(new { success = true, data = summary });
        }

        [HttpPost][Authorize]
        public async Task<ActionResult> CreateReview(CreateDanhGiaDto dto)
        {
            try
            {
                var review = await _reviewService.CreateReviewAsync(GetCurrentUserId(), dto);
                return CreatedAtAction(nameof(GetReview), new { id = review.MaDanhGia }, new { success = true, data = review });
            }
            catch (InvalidOperationException ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPut("{id}")][Authorize]
        public async Task<ActionResult> UpdateReview(int id, UpdateDanhGiaDto dto)
        {
            var review = await _reviewService.UpdateReviewAsync(id, GetCurrentUserId(), dto);
            return review == null ? NotFound(new { success = false, message = "Không tìm thấy đánh giá" }) : Ok(new { success = true, data = review });
        }

        [HttpDelete("{id}")][Authorize]
        public async Task<ActionResult> DeleteReview(int id)
        {
            var result = await _reviewService.DeleteReviewAsync(id, GetCurrentUserId());
            return result ? Ok(new { success = true, message = "Xóa đánh giá thành công" }) : NotFound(new { success = false, message = "Không tìm thấy đánh giá" });
        }

        [HttpGet("can-review/{hotelId}")][Authorize]
        public async Task<ActionResult> CanUserReviewHotel(int hotelId)
        {
            var canReview = await _reviewService.CanUserReviewHotelAsync(GetCurrentUserId(), hotelId);
            return Ok(new { success = true, data = new { canReview } });
        }

        private int GetCurrentUserId() { var claim = User.Claims.FirstOrDefault(x => x.Type == ClaimTypes.NameIdentifier)?.Value; return int.Parse(claim ?? "0"); }
    }
}

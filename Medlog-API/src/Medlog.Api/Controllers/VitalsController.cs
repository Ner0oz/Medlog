using MediatR;
using Medlog.Application.Vitals.Commands;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers
{
    [ApiController]
    [Route("api/v1/schedules")]
    public class VitalsController : ControllerBase
    {
        private readonly IMediator _mediator;

        public VitalsController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateVitalCommand command)
        {
            var result = await _mediator.Send(command);
            return Ok(result);
        }

        // You can later add GET, PUT, DELETE
    }
}

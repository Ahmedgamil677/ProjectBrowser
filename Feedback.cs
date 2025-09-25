namespace ProjectBrowser.Models
{
    public class Feedback
    {
        public int Id { get; set; }
        public int ProjectId { get; set; }
        public string Name { get; set; } = null!;

        public string Comment { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
    }
}

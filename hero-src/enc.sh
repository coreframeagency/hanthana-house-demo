# enc.sh DIR key crf maxrate
D=$1;K=$2;O=/home/claude/hh/site/film;mkdir -p $O
C="-c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -crf $3 -maxrate $4 -bufsize 2x -movflags +faststart -an -color_primaries bt709 -color_trc bt709 -colorspace bt709"
C=${C/2x/$(( ${4%k}*2 ))k}
F="eq=gamma=1.04:saturation=1.05,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
nice ffmpeg -loglevel error -y -framerate 30 -start_number 0 -i $D/%05d.jpg -frames:v 630 -vf "$F" -g 60 $C $O/$K-flight.mp4
# loop: camera path is periodic; the last 45 frames melt into 45 frames taken from the same camera just before the loop starts
nice ffmpeg -loglevel error -y -framerate 30 -start_number 630 -i $D/%05d.jpg -framerate 30 -start_number 585 -i $D/h%05d.jpg -filter_complex "[0:v]trim=end_frame=435,setpts=PTS-STARTPTS[a];[0:v]trim=start_frame=435:end_frame=480,setpts=PTS-STARTPTS[t];[1:v]trim=end_frame=45,setpts=PTS-STARTPTS[p];[t][p]blend=all_expr='A*(1-(N+1)/46)+B*((N+1)/46)'[x];[a][x]concat=n=2:v=1,$F[o]" -map "[o]" -g 60 $C $O/$K-loop.mp4
ffmpeg -loglevel error -y -i $D/00630.jpg -quality 82 $O/$K-end.webp
ls -la $O; for f in flight loop; do ffprobe -v error -count_frames -show_entries stream=nb_read_frames,duration -of csv=p=0 $O/$K-$f.mp4;done

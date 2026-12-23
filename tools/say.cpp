#include "RHVoice.h"
#include <cstdio>
#include <vector>
#include <string>
#include <fstream>
#include <sstream>
#include <iostream>
struct St{std::vector<short> pcm;int sr=24000;};
static int ssr(int r,void*u){((St*)u)->sr=r;return 1;}
static int play(const short*s,unsigned n,void*u){auto*x=(St*)u;x->pcm.insert(x->pcm.end(),s,s+n);return 1;}
static void done(void*){}
int main(int c,char**v){ // say list.tsv outdir : id<TAB>rate<TAB>pitch<TAB>text
 RHVoice_init_params p{}; p.data_path=nullptr;p.config_path=nullptr; p.callbacks.set_sample_rate=ssr;p.callbacks.play_speech=play;p.callbacks.done=done;
 auto e=RHVoice_new_tts_engine(&p); if(!e){std::cerr<<"no engine\n";return 1;}
 std::ifstream f(v[1]);std::string l;int n=0;
 while(std::getline(f,l)){std::stringstream s(l);std::string id,r,t,x;std::getline(s,id,'\t');std::getline(s,r,'\t');std::getline(s,t,'\t');std::getline(s,x);
  RHVoice_synth_params q{};q.voice_profile="Anatol";q.absolute_rate=0;q.absolute_pitch=0;q.absolute_volume=0;q.relative_rate=std::stod(r);q.relative_pitch=std::stod(t);q.relative_volume=1;q.punctuation_mode=RHVoice_punctuation_none;q.capitals_mode=RHVoice_capitals_off;
  St o;auto m=RHVoice_new_message(e,x.c_str(),x.size(),RHVoice_message_text,&q,&o);if(!m){std::cerr<<"fail "<<id<<"\n";continue;}RHVoice_speak(m);RHVoice_delete_message(m);
  std::string fn=std::string(v[2])+"/"+id+".wav";FILE*w=fopen(fn.c_str(),"wb");unsigned d=o.pcm.size()*2,z=36+d,sr=o.sr,br=sr*2,k16=16;short one=1,two=2,b16=16;fwrite("RIFF",1,4,w);fwrite(&z,4,1,w);fwrite("WAVEfmt ",1,8,w);fwrite(&k16,4,1,w);fwrite(&one,2,1,w);fwrite(&one,2,1,w);fwrite(&sr,4,1,w);fwrite(&br,4,1,w);fwrite(&two,2,1,w);fwrite(&b16,2,1,w);fwrite("data",1,4,w);fwrite(&d,4,1,w);fwrite(o.pcm.data(),1,d,w);fclose(w);n++;}
 std::cerr<<n<<" done\n";}
